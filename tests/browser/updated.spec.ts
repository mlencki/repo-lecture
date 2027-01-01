// A page that is open while the tool is updated: it goes on with the new one by itself, at a moment that takes nothing away.
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page, Route } from 'playwright/test';
import { KINDS } from '../../engine/scenes/schemas.ts';
import type { Course } from '../../engine/server/course/course.ts';
import { buildPage } from '../../engine/server/http/build-page.ts';
import { createFront, type MakeFront } from '../../engine/server/http/front.ts';
import { course, publish, serve } from '../installation.ts';
import { choose, goOn, LESSON, write } from './exercise.ts';
import { aboutOf, buttonOf, expect, type Installed, positionOf, test, WRITTEN } from './test.ts';

/** The page as another version of the tool would have it: the same, under another name, and so is its script. */
const another: MakeFront = async () => {
    const { version, files } = await buildPage();
    const renamed = (text: string) =>
        text.replaceAll(version, 'another').replace(/assets\/index-[^"]+\.js/, 'assets/another.js');
    return createFront({
        version: 'another',
        files: new Map(
            [...files].map(([name, content]) => [
                renamed(name),
                /\.(js|html)$/.test(name) ? Buffer.from(renamed(content.toString())) : content,
            ]),
        ),
    });
};

const heading = (page: Page) => page.getByRole('heading', { name: 'Your course' });
/** Marks the page that is open; the mark is gone when it was loaded again. */
const mark = (page: Page) => page.evaluate(() => void Object.assign(window, { before: true }));
/** Gives the page the time and an answer of the server to load again, and says whether it is still the one that was marked. */
async function stays(page: Page): Promise<boolean> {
    for (let look = 0; look < 3; look++) {
        await page.clock.runFor(2000);
        await page.evaluate(() => fetch('/').then((answer) => answer.text()));
    }
    return page.evaluate(() => 'before' in window);
}

/** Stops the server and starts one with this page in its place, until the open page has read the course from it. */
async function restart(page: Page, { env, port, server }: Installed, front?: MakeFront) {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
    const read = page.waitForResponse((response) => response.url().includes('/api/state') && response.ok());
    const next = await serve(env, { port, front });
    await read;
    return next.server;
}

test('an open page loads again once the tool was updated, and stays as it is when only the server was started anew', async ({
    page,
    install,
}) => {
    const installed = await install('demo');
    await page.clock.install();
    await page.goto(`${installed.address}/?course=demo#plan`);
    await expect(heading(page)).toBeVisible();
    await mark(page);
    const same = await restart(page, installed);
    expect(await stays(page)).toBe(true);
    const newer = await restart(page, { ...installed, server: same }, another);
    await page.waitForFunction(() => !('before' in window));
    await expect(heading(page)).toBeVisible();
    // It is the new one now, and is left alone.
    await mark(page);
    const again = await restart(page, { ...installed, server: newer }, another);
    expect(await stays(page)).toBe(true);
    again.closeAllConnections();
    again.close();
});

const planOf = (page: Page) => page.getByRole('navigation').getByRole('link', { name: 'Plan' });
/** A write that has not arrived yet. */
let underWay: Route | undefined;
/** What the viewer would lose, and what they do that sets the page free. */
const HOLDS: { held: string; place: string; begin(page: Page): Promise<unknown>; end(page: Page): Promise<unknown> }[] =
    [
        {
            held: 'a lesson that was begun',
            place: WRITTEN,
            begin: (page) => positionOf(page).fill('15'),
            end: (page) => planOf(page).click(),
        },
        {
            held: 'an answer in a lesson that stands at its beginning again',
            place: LESSON,
            async begin(page) {
                await buttonOf(page, 'Play').click();
                await goOn(page);
                await choose(page, 'An order with no items');
                await buttonOf(page, 'Pause').click();
                await positionOf(page).fill('0');
            },
            end: (page) => planOf(page).click(),
        },
        // Taken away, a text is as unsaved as one that was written; saved, it holds nothing though it stands there.
        {
            held: 'a text that is not as it was saved',
            place: 'profile',
            async begin(page) {
                await aboutOf(page).fill('');
                // Left: a field the viewer is in holds by itself.
                await aboutOf(page).blur();
            },
            end: (page) => buttonOf(page, 'Save').click(),
        },
        {
            held: 'a change on its way to the server',
            place: WRITTEN,
            async begin(page) {
                await page.route('**/api/progress*', (route) => {
                    underWay = route;
                });
                await page.getByRole('checkbox', { name: 'Watched' }).click();
                await expect.poll(() => underWay).toBeDefined();
            },
            end: async () => underWay?.continue(),
        },
    ];

for (const { held, place, begin, end } of HOLDS)
    test(`an update takes nothing away: ${held}`, async ({ page, install }) => {
        const installed = await install('demo');
        const c = course(installed.env);
        write({ write: (file, value) => writeFileSync(join(c.dir, file), JSON.stringify(value)) }, [
            KINDS.quiz.meta.example,
            null,
        ]);
        for (const lesson of [WRITTEN, LESSON]) await publish(c, lesson);
        await page.clock.install();
        await page.goto(`${installed.address}/?course=demo#${place}`);
        await begin(page);
        await mark(page);
        const newer = await restart(page, installed, another);
        expect(await stays(page)).toBe(true);
        await end(page);
        await page.waitForFunction(() => !('before' in window));
        await expect(planOf(page)).toBeVisible();
        newer.closeAllConnections();
        newer.close();
    });

/** What once held the page and holds it no longer: nothing the viewer wrote is lost. */
const RELEASES: {
    released: string;
    place: string;
    prepare(c: Course): void;
    act(page: Page, c: Course): Promise<unknown>;
}[] = [
    {
        released: 'a profile only the agent wrote anew',
        place: 'profile',
        prepare: (c) => writeFileSync(join(c.dir, 'profile.json'), '{"about":"I know SQL."}'),
        async act(page, c) {
            await expect(aboutOf(page)).toHaveValue('I know SQL.');
            writeFileSync(join(c.dir, 'profile.json'), '{"about":"They know SQL."}');
            await expect(page.getByText('This was changed meanwhile.')).toBeVisible();
        },
    },
    {
        released: 'the words about the viewer, once they are saved',
        place: 'start',
        prepare: (c) => rmSync(join(c.dir, 'profile.json'), { force: true }),
        async act(page) {
            await aboutOf(page).fill('I know SQL.');
            await buttonOf(page, 'Save').click();
            await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible();
        },
    },
];

for (const { released, place, prepare, act } of RELEASES)
    test(`an update does not wait for ${released}`, async ({ page, install }) => {
        const installed = await install('demo');
        const c = course(installed.env);
        prepare(c);
        await page.clock.install();
        await page.goto(`${installed.address}/?course=demo#${place}`);
        await act(page, c);
        await mark(page);
        const newer = await restart(page, installed, another);
        await stays(page).catch(() => false);
        await page.waitForFunction(() => !('before' in window));
        newer.closeAllConnections();
        newer.close();
    });
