// The numbers a panel of code is laid out by: which lines it shows, at what size, and how wide a line may be.
import { expect, test } from 'vitest';
import {
    diffRows,
    heightOf,
    LEFT,
    mostCharacters,
    PAIR,
    RIGHT,
    ROWS,
    SIZE,
    sizeFor,
    WIDTH,
    windowStart,
} from '../engine/scenes/code/layout.ts';
import { ROOM } from '../engine/scenes/parts/room.ts';
import { ADVANCE, columns } from '../engine/scenes/parts/text.ts';
import { excerptsOf, type Scene } from '../engine/scenes/schemas.ts';

test('a short file is shown whole; of a long one, a window of rows with the lit lines in its middle, kept inside the file', () => {
    expect(windowStart([5, 6], ROWS)).toBe(1);
    expect(windowStart([14, 15], ROWS)).toBe(1);
    // Three lit lines leave twelve rows: six above them.
    expect(windowStart([20, 22], 40)).toBe(14);
    // An odd number of rows to spare: the row more is below.
    expect(windowStart([20, 21], 40)).toBe(14);
    expect(windowStart([2, 3], 40)).toBe(1);
    expect(windowStart([38, 40], 40)).toBe(26);
    expect(windowStart([10, 24], 40)).toBe(10);
});

test.each([WIDTH.alone, WIDTH.withPath, PAIR.width])(
    'in a panel of %i pixels the longest line that passes fits at the smallest size, and one more would not',
    (width) => {
        const room = width - LEFT - RIGHT;
        const most = mostCharacters(width);
        expect(most * SIZE.least * ADVANCE).toBeLessThanOrEqual(room);
        expect((most + 1) * SIZE.least * ADVANCE).toBeGreaterThan(room);
        expect(sizeFor(most, width, ROWS)).toBeGreaterThanOrEqual(SIZE.least);
        expect(most * sizeFor(most, width, ROWS) * ADVANCE).toBeLessThanOrEqual(room);
        // Short lines are not drawn larger than the largest size, and no line smaller than the smallest.
        expect(sizeFor(10, width, 3)).toBe(SIZE.most);
        expect(sizeFor(0, width, 3)).toBe(SIZE.most);
        expect(sizeFor(most * 2, width, ROWS)).toBe(SIZE.least);
        // Between the two, the largest size at which the line fits, to a tenth of a pixel.
        const size = sizeFor(most - 20, width, ROWS);
        expect(size).toBeGreaterThan(SIZE.least);
        expect((most - 20) * size * ADVANCE).toBeLessThanOrEqual(room);
        expect((most - 20) * (size + 0.1) * ADVANCE).toBeGreaterThan(room);
    },
);

test('the rows of a full panel are inside the room of a scene, and those of a short one are larger', () => {
    const [full, short] = [ROWS, 4].map((rows) => ({ rows, size: sizeFor(10, WIDTH.alone, rows) }));
    expect(heightOf(full.rows, full.size)).toBeLessThanOrEqual(ROOM.height);
    expect(heightOf(short.rows, short.size)).toBeLessThanOrEqual(ROOM.height);
    expect(short.size).toBeGreaterThan(full.size);
});

test('the width of a text counts a character the code font lacks as two', () => {
    expect(columns('const a = 1;')).toBe(12);
    // Letters with marks, arrows and lines of a box are in the font.
    expect(columns('// żółć, naïve → ok ─')).toBe('// żółć, naïve → ok ─'.length);
    expect(columns('// 注文')).toBe(7);
    expect(columns('// 한글')).toBe(7);
    expect(columns('ok 🙂')).toBe(5);
});

test('the lines a scene puts on the stage: a window around most excerpts, the change and a few lines around it for a diff', () => {
    const rows = (scene: Scene, total: number) => excerptsOf(scene).map((excerpt) => excerpt.rows(total));
    expect(rows({ type: 'code', file: 'a.js', lines: [20, 22] }, 40)).toEqual([[14, 28]]);
    expect(rows({ type: 'code', file: 'a.js', lines: [2, 3] }, 5)).toEqual([[1, 5]]);
    expect(rows({ type: 'diff', file: 'a.js', lines: [20, 22], before: ['x'] }, 40)).toEqual([[18, 24]]);
    expect(rows({ type: 'diff', file: 'a.js', lines: [1, 2], before: [] }, 3)).toEqual([[1, 3]]);
    // Eight new lines and five before them leave one row either side.
    expect(diffRows([10, 17], 5, 40)).toEqual([9, 18]);
    expect(rows({ type: 'term', term: 'a', meaning: 'b', file: 'a.js', lines: [3, 4] }, 40)).toEqual([[3, 4]]);
    expect(rows({ type: 'quote', text: 'a', source: 'b' }, 40)).toEqual([]);
    // A pair and a step of a morph draw their lines alone; a call and what it runs each have a window.
    const [left, right] = [3, 20].map((line) => ({ file: 'a.js', lines: [line, line + 3] as [number, number] }));
    expect(rows({ type: 'pair', left, right, links: [{ from: 3, to: 20, label: 'a' }] }, 40)).toEqual([
        left.lines,
        right.lines,
    ]);
    expect(rows({ type: 'morph', title: 'a', file: 'a.js', lines: [3, 9] }, 40)).toEqual([[3, 9]]);
    expect(rows({ type: 'morph', title: 'a', file: 'a.js', code: ['a'] }, 40)).toEqual([]);
    expect(rows({ type: 'dive', ...left, call: 'a', into: right }, 40)).toEqual([
        [1, 15],
        [15, 29],
    ]);
    // Of a long part of an outline the first lines, as many as there are rows; the lesson does not stand on them.
    const outline = excerptsOf({
        type: 'outline',
        file: 'a.js',
        parts: [
            { name: 'a', lines: [1, 4] },
            { name: 'b', lines: [10, 39] },
        ],
    });
    expect(outline.map(({ lines, rows, extra }) => [lines, rows(40), extra])).toEqual([
        [[1, 4], [1, 15], true],
        [[10, 24], [10, 24], true],
    ]);
});
