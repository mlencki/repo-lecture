// Films that were made before, drawn again by the page of today: a film is right when every moment of it is drawn
// without an error, near the end of each segment the stage shows the words it showed when they were kept, and nothing
// that is in its file goes unread.
// The words are compared and nothing of how they look or in what order they lie on the page.
//
// It also runs alone, for the films of courses that are not in this repository. Give it a copy of them:
//     node tests/films.ts <folder> --keep    before a change: keeps the words of every film below the folder
//     node tests/films.ts <folder>           after it: says what is no longer drawn as it was
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { type ConsoleMessage, chromium, type Page } from 'playwright/test';
import { STAGE } from '../engine/scenes/parts/room.ts';
import { Scene } from '../engine/scenes/schemas.ts';
import { type Film, parseFilm, stillTime } from '../engine/shared/lesson/film.ts';
import { toCurrentFormat } from '../engine/shared/stored.ts';
import { emptyFolder, envOf, ROOT, serve } from './installation.ts';

/** What is seen of each segment: the kind of its scene, and every word on the stage. */
export type Words = { scene: string; words: string }[];

export const jsonOf = (file: string) => JSON.parse(readFileSync(file, 'utf8'));

let opened = 0;

/**
 * Draws a film as its file holds it, on a page of a server that may hold any course. What the page says went wrong is
 * thrown, with the segment it was drawing.
 */
export async function draw(page: Page, address: string, file: unknown): Promise<Words> {
    // The page would wait for ever for a film it cannot read.
    const film = parseFilm(file);
    const errors: string[] = [];
    const threw = (error: Error) => errors.push(error.message);
    const said = (message: ConsoleMessage) => message.type() === 'error' && errors.push(message.text());
    page.on('pageerror', threw).on('console', said);
    await page.route('**/api/lessons/*/film*', (route) => route.fulfill({ json: file }));
    try {
        await page.setViewportSize(STAGE);
        await page.goto(`${address}/?frame&film=${opened++}#${film.id}`);
        await page.waitForFunction(() => window.__film !== undefined);
        const seen: Words = [];
        for (const [index, segment] of film.segments.entries()) {
            const last = stillTime(segment);
            for (const time of [segment.start, (segment.start + last) / 2, last]) {
                await page.evaluate((at) => window.__setTime(at), time);
                const drawn = await page.locator('[data-stage]').count();
                if (errors.length || !drawn)
                    throw new Error(
                        `segment ${index + 1} (${segment.scene.type}) at ${time.toFixed(1)} s: ${errors[0] ?? 'nothing is drawn'}`,
                    );
            }
            seen.push({ scene: segment.scene.type, words: await wordsOn(page) });
        }
        return seen;
    } finally {
        page.off('pageerror', threw).off('console', said);
        await page.unroute('**/api/lessons/*/film*');
    }
}

/** Every word on the stage that is seen. */
const wordsOn = (page: Page): Promise<string> =>
    page.locator('[data-stage]').evaluate((element) => {
        const texts: string[] = [];
        const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (nodes.nextNode())
            if (nodes.currentNode.parentElement?.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
                texts.push(nodes.currentNode.textContent ?? '');
        return texts.join(' ').split(/\s+/).filter(Boolean).join(' ');
    });

/** The parts of a value that are not in another, by their place. What the other has more is no loss. */
function gone(value: unknown, read: unknown, place = ''): string[] {
    if (typeof value !== 'object' || value === null) return Object.is(value, read) ? [] : [place];
    if (typeof read !== 'object' || read === null) return [place];
    return Object.entries(value).flatMap(([name, part]) =>
        gone(part, (read as Record<string, unknown>)[name], place ? `${place}.${name}` : name),
    );
}

/** What the tool of today no longer reads of a film. No word on the stage tells of a mark, a colour or a time that is lost. */
export function lost(file: unknown): string[] {
    const film = toCurrentFormat('film', file) as Film;
    return [
        ...gone(film, parseFilm(file)).map((place) => `is not read any more: ${place}`),
        ...film.segments.flatMap(({ scene }, index) =>
            (Scene.safeParse(scene).error?.issues ?? []).map(
                ({ path, message }) =>
                    `segment ${index + 1} (${scene.type}) is not a scene of today: ${path.join('.')} ${message}`,
            ),
        ),
    ];
}

/** The words of one list that are not in the other, each as often as it is missing there. */
function without(words: string[], others: string[]): string[] {
    const left = [...others];
    return words.filter((word) => {
        const at = left.indexOf(word);
        if (at >= 0) left.splice(at, 1);
        return at < 0;
    });
}

/** What is not shown as it was, one line for each segment. */
export function changes(before: Words, now: Words): string[] {
    return Array.from({ length: Math.max(before.length, now.length) }, (_, index) => {
        // A name or a sign is one piece, however the page puts them together: code is drawn in pieces.
        const [old, drawn] = [before, now].map((all) => all[index]?.words.match(/[\p{L}\p{N}_]+|\S/gu) ?? []);
        const [gone, added] = [without(old, drawn), without(drawn, old)];
        const said = [
            gone.length && `no longer shows: ${gone.join(' ')}`,
            added.length && `now shows: ${added.join(' ')}`,
        ].filter(Boolean);
        return said.length ? `segment ${index + 1} (${(before[index] ?? now[index]).scene}) ${said.join('; ')}` : '';
    }).filter(Boolean);
}

/** The films that lie among the tests. */
export const OLD = join(ROOT, 'tests/fixtures/old');
/** Every film below a folder, by its path. */
export const filmsIn = (folder: string): string[] => globSync('**/film.json', { cwd: folder }).sort();
/** The file beside a film that keeps the words it showed. */
export const wordsFile = (film: string): string => film.replace(/film\.json$/, 'words.json');

async function run(folder: string, keep: boolean): Promise<number> {
    const films = filmsIn(folder);
    const browser = await chromium.launch({ chromiumSandbox: false });
    const page = await browser.newPage();
    const { dir, remove } = emptyFolder('films');
    const { server, port } = await serve(envOf(dir));
    let wrong = films.length ? 0 : 1;
    if (wrong) console.error(`there is no film.json below ${folder}`);
    for (const name of films) {
        const kept = wordsFile(join(folder, name));
        const said: string[] = [];
        try {
            const file = jsonOf(join(folder, name));
            const now = await draw(page, `http://127.0.0.1:${port}`, file);
            said.push(...lost(file));
            if (keep) writeFileSync(kept, `${JSON.stringify(now, null, 1)}\n`);
            else if (existsSync(kept)) said.push(...changes(jsonOf(kept), now));
            else said.push('is drawn, but no words were kept to compare: run --keep before a change');
        } catch (error) {
            said.push((error as Error).message);
        }
        if (said.length) wrong++;
        console.log(
            [
                `${said.length ? 'WRONG' : keep ? 'kept' : 'as before'}  ${name}`,
                ...said.map((each) => `    ${each}`),
            ].join('\n'),
        );
    }
    await browser.close();
    server.close();
    remove();
    return wrong ? 1 : 0;
}

if (import.meta.main) {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: { keep: { type: 'boolean', default: false } },
    });
    if (positionals.length !== 1) {
        console.error('node tests/films.ts <folder> [--keep]');
        process.exit(2);
    }
    process.exit(await run(positionals[0], values.keep));
}
