// The files of engine/scenes/generated are written from what they are about, and held to it here. To write them:
//     docker compose run --rm -v ./engine/scenes/generated:/app/engine/scenes/generated app npm run generate
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { expect, test } from 'vitest';

// By its path alone: this must also run when the files it writes are missing.
const SCENES = join(import.meta.dirname, '../engine/scenes');
const GENERATED = join(SCENES, 'generated');

const kinds = globSync('*/schema.ts', { cwd: SCENES }).map(dirname).sort();

/** A module that imports one thing from the folder of every kind and exports them all under one name. */
const listOfKinds = (about: string, name: string, importOf: (kind: string) => string) =>
    [
        `// ${about} Written by tests/generated.test.ts, never by hand.`,
        ...kinds.map(importOf),
        '',
        `export const ${name} = {`,
        ...kinds.map((kind) => `    ${kind},`),
        '};',
        '',
    ].join('\n');

test('every kind of scene is registered', async () => {
    await expect(
        listOfKinds(
            'The schema, the example and the hooks of every kind of scene.',
            'KINDS',
            (kind) => `import * as ${kind} from '../${kind}/schema.ts';`,
        ),
    ).toMatchFileSnapshot(join(GENERATED, 'kinds.ts'));
    await expect(
        listOfKinds(
            'The component that draws each kind of scene.',
            'SCENES',
            (kind) => `import { Scene as ${kind} } from '../${kind}/Scene.tsx';`,
        ),
    ).toMatchFileSnapshot(join(GENERATED, 'scenes.ts'));
});

/** The weights the scenes set their text in. */
const WEIGHTS = [400, 500, 600];
/** Those of Latin-1, and the signs that writers of lessons use beside them. */
const CHARACTERS = `${Array.from({ length: 0x100 }, (_, code) => String.fromCodePoint(code))
    .join('')
    .replace(/[\p{C}\u{a0}]/gu, '')}–—‘’‚“”„…•‹›€™−←↑→↓↔≤≥≠✓`;

/** Letters of other languages that the font lacks, and that stand in a text one by one. */
const LETTERS_LACKED = 'łŁđĐħĦŧŦıœŒŋŊ';
/** Whole alphabets that the font lacks: a text in one is as wide as so many letters of the middle width. */
const ALPHABETS_LACKED = [
    ['а', 'я'],
    ['А', 'Я'],
    ['α', 'ω'],
    ['Α', 'Ω'],
].map(([first, last]) => {
    const from = first.charCodeAt(0);
    const letters = Array.from({ length: last.charCodeAt(0) - from + 1 }, (_, index) =>
        String.fromCharCode(from + index),
    );
    return letters.filter((letter) => /\p{L}/u.test(letter)).join('');
});

/**
 * The width of every character of the font, in thousandths of the size of the text, by its weight. The browser that
 * draws the films measures it: it needs no other reader of fonts, and none could be closer to what is drawn.
 */
async function widthsOfSora(): Promise<Record<string, [number, string][]>> {
    const font = readFileSync(join(SCENES, '../web/fonts/sora-latin-wght-normal.woff2'), 'base64');
    const browser = await chromium.launch({ chromiumSandbox: false });
    const page = await browser.newPage();
    await page.setContent(
        `<style>@font-face { font-family: Sora; font-weight: 100 800; src: url(data:font/woff2;base64,${font}) }</style>`,
    );
    const widths = await page.evaluate(
        async ([weights, characters, letters, alphabets]) => {
            const drawing = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
            const widthIn = (font: string, character: string) => {
                drawing.font = font;
                return drawing.measureText(character).width;
            };
            // What the font does not have comes from the font named after it, and is as wide as that one has it.
            const isIn = (character: string) =>
                widthIn('1000px Sora, monospace', character) === widthIn('1000px Sora, serif', character) &&
                widthIn('1000px Sora, monospace', character) !== widthIn('1000px monospace', character);
            await Promise.all(weights.map((weight) => document.fonts.load(`${weight} 10px Sora`)));
            const own = [...characters].filter(isIn);
            return weights.map((weight) => {
                // As the page names the fonts: what Sora lacks is drawn by the font of the computer.
                const width = (text: string) => widthIn(`${weight} 1000px Sora, system-ui, sans-serif`, text);
                const byWidth = Object.groupBy([...own, ...letters], (character) => Math.round(width(character)));
                return [
                    weight,
                    [
                        ...Object.entries(byWidth).map(([width, all = []]) => [Number(width), all.join('')]),
                        ...alphabets.map((alphabet) => [Math.round(width(alphabet) / alphabet.length), alphabet]),
                    ],
                ];
            });
        },
        [WEIGHTS, CHARACTERS, LETTERS_LACKED, ALPHABETS_LACKED] as const,
    );
    await browser.close();
    return Object.fromEntries(widths);
}

/** A text as the formatter would write it. */
const quoted = (text: string) =>
    text.includes("'") && !text.includes('"')
        ? `"${text.replaceAll('\\', '\\\\')}"`
        : `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;

test('the widths of the characters are those of the font', async () => {
    const lines = Object.entries(await widthsOfSora()).flatMap(([weight, widths]) => [
        `    ${weight}: [`,
        ...widths.map(([width, characters]) => `        [${width}, ${quoted(characters)}],`),
        '    ],',
    ]);
    await expect(
        [
            '// How wide the characters of the font Sora are, in thousandths of the size of the text, by its weight.',
            '// Written by tests/generated.test.ts, never by hand.',
            'export const WIDTHS: Record<Weight, [width: number, characters: string][]> = {',
            ...lines,
            '};',
            `export type Weight = ${WEIGHTS.join(' | ')};`,
            '',
        ].join('\n'),
    ).toMatchFileSnapshot(join(GENERATED, 'widths.ts'));
});
