// The texts of scenes are held to the width they have on the stage, by the widths of the letters in the font.
import { expect, test } from 'vitest';
import { roomFor } from '../engine/scenes/parts/room.ts';
import { rowsOf, type TextStyle, widthOf } from '../engine/scenes/parts/text.ts';
import { hooksOf, KINDS, Scene } from '../engine/scenes/schemas.ts';

const lanes = (label: string) => ({
    ...KINDS.lanes.meta.example,
    lanes: [
        { name: 'one', spans: [{ from: 0, to: 0.17, label }] },
        { name: 'two', spans: [{ from: 0, to: 1 }] },
    ],
    marks: [],
});
const refused = (scene: object) => Scene.safeParse(scene).error?.issues.map(({ path }) => path.join('.')) ?? [];
const warned = (scene: object) => {
    const read = Scene.parse(scene);
    // These kinds ask the target for nothing.
    return hooksOf(read).warnings?.(read, undefined as never) ?? [];
};

test('a text is as wide as its letters are: capitals are wider, and a letter with an accent is as wide as without', () => {
    expect(widthOf('MIGRATION WINDOW', { size: 21 })).toBeCloseTo(236.8, 0);
    expect(widthOf('migration window', { size: 21 })).toBeLessThan(200);
    expect(widthOf('crème', { size: 21 })).toBe(widthOf('creme', { size: 21 }));
    expect(widthOf('cart', { size: 21, weight: 600 })).toBeGreaterThan(widthOf('cart', { size: 21 }));
    expect(widthOf('cart', { size: 20, mono: true })).toBe(48);
});

test('letters the font lacks have the width of those that stand in for them', () => {
    const inEms = (text: string) => widthOf(text, { size: 1 }) / [...text].length;
    expect(inEms('łŁđø')).toBeLessThan(0.8);
    expect(inEms('корзина')).toBeGreaterThan(0.5);
    expect(inEms('корзина')).toBeLessThan(0.7);
    expect(inEms('注文')).toBe(1);
    expect(inEms('🛒')).toBe(1.3);
});

test('a text goes on to the next line where a word does not fit', () => {
    expect(rowsOf('one mug', 1000, { size: 20 })).toBe(1);
    expect(rowsOf('one mug and two pens', 90, { size: 20 })).toBe(3);
});

test('a label that is cut only because its letters are wide is warned about, and one with too many letters is refused', () => {
    expect(warned(lanes('MIGRATION WINDOW'))).toEqual([
        'lanes.0.spans.0.label: "MIGRATION WINDOW" is 237 pixels wide and has 225: shorten it',
    ]);
    expect(refused(lanes('the window of the migration'))).toEqual(['lanes.0.spans.0.label']);
    // Seventeen narrow letters: refused when every letter was taken to be equally wide.
    expect(refused(lanes('fills a little bit'))).toEqual([]);
    expect(warned(lanes('fills a little bit'))).toEqual([]);
});

test('the name of a lane is held to the room before its first span', () => {
    const named = (name: string) => ({
        ...lanes('one'),
        lanes: [{ name, spans: [{ from: 0, to: 1 }] }, lanes('one').lanes[1]],
    });
    expect(warned(named('payments'))).toEqual([]);
    expect(warned(named('BACKGROUND WORKERS'))).toEqual([
        'lanes.0.name: "BACKGROUND WORKERS" is 363 pixels wide and has 268: shorten it',
    ]);
});

test('the columns of a matrix, the places of a grid, the boxes of a flow and the shapes of a drawing warn of wide letters', () => {
    const { matrix, flow, sketch } = KINDS;
    const many = Array.from({ length: 9 }, (_, index) => `M${index}`);
    const wide = {
        ...matrix.meta.example,
        columns: ['WWWWWWWWWWW', ...many.slice(1)],
        rows: ['one', 'two'].map((name) => ({ name, cells: many })),
        all: undefined,
    };
    expect(warned(wide)).toHaveLength(1);
    const group = { name: 'MMMMM WWWW', from: 0, to: 0 };
    expect(warned({ type: 'cells', title: 'A grid', rows: [{ cells: ['1', '2'] }], groups: [group] })).toHaveLength(1);
    const [first, ...others] = flow.meta.example.nodes;
    const boxed = { ...flow.meta.example, nodes: [{ ...first, label: 'WWWWWWWWWWWWWWWWWW' }, ...others] };
    expect(warned(boxed)).toHaveLength(1);
    const box = {
        id: 'one',
        kind: 'box',
        points: [
            [10, 10],
            [30, 20],
        ],
        label: 'WWWWWWWWWWWWWW',
    };
    expect(warned({ ...sketch.meta.example, shapes: [box] })).toHaveLength(1);
});

test('what was accepted before the letters were measured is only warned about', () => {
    const cells = Array.from({ length: 14 }, () => '12345678');
    const grid = { type: 'cells', title: 'A grid', rows: [{ name: 'WMWMWMWMWMWMWMWMWM', cells }] };
    expect(refused(grid)).toEqual([]);
    expect(warned(grid)).toHaveLength(1);
    // A picture is drawn as wide as two letters, and was counted as one.
    const pictures = Array.from({ length: 18 }, () => 'b✅a✅✅');
    const ticks = { type: 'cells', title: 'A grid', rows: [{ name: 'the orders', cells: pictures }] };
    expect(refused(ticks)).toEqual([]);
    expect(warned(ticks)).toHaveLength(1);
    const { example } = KINDS.matrix.meta;
    const columns = Array.from({ length: 9 }, (_, index) => `注文注文注文注文注文${index}`);
    const rows = example.rows.map(({ name }) => ({ name, cells: columns.map(() => 'yes') }));
    const matrix = { ...example, columns, rows };
    expect(refused(matrix)).toEqual([]);
    expect(warned(matrix)).toHaveLength(9);
});

test('a table breaks no cell into more lines to be larger when only its head, in capitals, is small', () => {
    const cell = { size: 24, line: 32 };
    const heightIn = (width: number) => rowsOf('told when a charge has settled', width / 5, cell) * cell.line;
    const width = 5 * Math.ceil(widthOf('told when a charge has settled', cell));
    const scaleWith = (head: TextStyle) => roomFor({ head, cell }, heightIn, { width, height: 720 }).scale;
    expect(scaleWith({ size: 21, line: 32, capitals: true })).toBe(1);
    expect(scaleWith({ size: 21, line: 32 })).toBeGreaterThan(1);
});

test('a thing whose name and value do not stand side by side in its box is warned about', () => {
    const { example } = KINDS.holders.meta;
    const things = [{ id: 'list', name: 'THE WINDOW OF THE ORDER', value: '[mug, pen, cup, plates]' }];
    const scene = { ...example, things, holds: [{ from: 'cart', to: 'list' }] };
    expect(warned(scene)).toEqual([expect.stringContaining('things.0.name')]);
});

test('no example of a kind has a text that is cut', () => {
    for (const [kind, { meta }] of Object.entries(KINDS)) {
        const read = Scene.parse(meta.example);
        const asked = { refusals: () => [], linesOf: () => [], commitsOf: () => null, codeIn: () => ['x'] };
        const said = hooksOf(read).warnings?.(read, asked as never) ?? [];
        expect(
            said.filter((each) => each.includes('shorten it')),
            kind,
        ).toEqual([]);
    }
});
