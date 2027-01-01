// A kind of scene tells the tool about itself in its own folder. What its schema takes and its hooks forget would be
// lost without a word: these tests go over every kind.
import { expect, test } from 'vitest';
import { z } from 'zod';
import type { Asked } from '../engine/scenes/hooks.ts';
import { excerptsOf, hooksOf, KINDS, Scene } from '../engine/scenes/schemas.ts';

const ALL = Object.entries(KINDS).map(([kind, { schema, meta }]) => ({
    kind,
    schema: JSON.stringify(z.toJSONSchema(schema, { io: 'input' })),
    meta,
}));
const example = (meta: { example: unknown }) => Scene.parse(meta.example);

test.each(ALL)('$kind lists the things its schema lets light up with the voice', ({ schema, meta }) => {
    const { listed } = hooksOf(example(meta));
    expect(listed !== undefined).toBe(schema.includes('"said":'));
    if (listed) expect(listed(example(meta)).length).toBeGreaterThan(1);
});

test.each(ALL.filter(({ schema }) => schema.includes('"lines":')))(
    '$kind tells which lines of the target it draws',
    ({ meta }) => {
        expect(excerptsOf(example(meta)).length).toBeGreaterThan(0);
    },
);

/** A target without the things a scene names. */
const EMPTY: Asked = {
    refusals: (paths) => paths.map((path) => `${path} does not exist`),
    linesOf: (file) => `${file} does not exist`,
    pictureRefusal: (file) => `${file} does not exist`,
    commitsOf: () => null,
    codeIn: () => [],
    isEarlier: () => false,
};
const refusedIn = (target: Asked, scene: Scene) => hooksOf(scene).errors?.(scene, target) ?? [];

// The path of a request is an address, that of a case leads through a graph, and what a rating is about is a word.
const NAMES_A_PATH = /"(file|files|folder|path|about)":\{[^{}]*("items":\{[^{}]*)?"type":"string"/;
test.each(ALL.filter(({ kind, schema }) => NAMES_A_PATH.test(schema) && !['http', 'branch', 'rate'].includes(kind)))(
    '$kind is refused when what it names is not in the target',
    ({ meta }) => {
        // The check holds every excerpt to its file by itself.
        if (!excerptsOf(example(meta)).length) expect(refusedIn(EMPTY, example(meta))).not.toEqual([]);
    },
);

test('a line without anything on it and a name that is not there are refused, though the file is', () => {
    const written = (...lines: string[]): Asked => ({ ...EMPTY, linesOf: () => lines });
    const { screen, uses } = KINDS;
    const pressed = example(screen.meta);
    expect(refusedIn(written('', '', '', '', '', "router.post('/orders')"), pressed)).toEqual([]);
    expect(refusedIn(written('a', '', '', '', '', ' '), pressed)).toEqual([
        'order: there is nothing on line 6 of src/routes.js',
    ]);
    const used = Scene.parse({
        ...uses.meta.example,
        sets: [2],
        parts: [
            { name: 'A', from: 1, to: 1 },
            { name: 'B', from: 2, to: 2 },
        ],
    });
    expect(refusedIn(written('pay(cart)', 'cart = 1'), used)).toEqual([]);
    expect(refusedIn(written('pay(cart)', 'carts = 1'), used)).toEqual([
        'cart does not stand on line 2 of src/orders/create.js',
    ]);
    expect(refusedIn(written('a', 'b'), used)).toEqual(['cart stands nowhere in src/orders/create.js']);
});
