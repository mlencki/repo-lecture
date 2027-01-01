// How much code fits. The scene draws by these numbers and the check refuses by them, so nothing that passed is cut.
import type { Excerpt } from '../hooks.ts';
import { ROOM } from '../parts/room.ts';
import { ADVANCE, columns } from '../parts/text.ts';

export const ROWS = 15;
/** The two widths a panel of code comes in: alone, and with something beside it: a path, notes, or what an exercise asks. */
export const WIDTH = { alone: 1760, withPath: 1150 };
export const LEFT = 108;
export const RIGHT = 36;
/** The size code is drawn at: at least, as large as a row of a full panel holds, and at most. */
export const SIZE = { least: 16, full: 26, most: 34 };
const LEADING = 1.4;
/** A row at least; the bar with the file's name; the margin under the rows. */
const ROW = 40;
export const HEAD = 64;
export const FOOT = 24;

export const lengthOf = (line: { text: string }[]): number => columns(line.map((piece) => piece.text).join(''));

/** A tab is drawn as four spaces, so that the width of every line is known. */
export const spaced = (text: string): string => text.replaceAll('\t', '    ');

/** The text of a file as the lines the stage draws, however the file ends its lines. */
export const stageLines = (text: string): string[] => spaced(text.replace(/\r?\n$/, '')).split(/\r?\n/);

/** The first line shown: all of a short file, else a window with the lit lines in its middle. */
export function windowStart([first, last]: [number, number], total: number): number {
    if (total <= ROWS) return 1;
    const spare = ROWS - (last - first + 1);
    return Math.min(Math.max(1, first - Math.floor(spare / 2)), total - ROWS + 1);
}

/** An excerpt drawn with the lines around it, as many as the stage has rows: as most kinds draw theirs. */
export const windowed = (file: string, lines: [number, number], width: number): Excerpt => ({
    file,
    lines,
    width,
    rows(total) {
        const start = windowStart(lines, total);
        return [start, Math.min(total, start + ROWS - 1)];
    },
});

/** Of a stretch of a file, the lines that are read when it is opened: as many as the stage has rows. */
export const firstRows = ([first, last]: [number, number]): [number, number] => [
    first,
    Math.min(last, first + ROWS - 1),
];

/** Why two numbers are not lines of a file of so many lines; null when they are. */
export const outside = ([first, last]: [number, number], file: string, total: number): string | null =>
    last < first || last > total ? `lines ${first} to ${last} are not inside ${file}, which has ${total}` : null;

const tenth = (size: number) => Math.floor(size * 10) / 10;

/** The size at which lines of this many characters fit this width, and so many rows this height. */
export function sizeFor(longest: number, width: number, rows: number, height = ROOM.height - HEAD - FOOT): number {
    const wide = (width - LEFT - RIGHT) / (Math.max(1, longest) * ADVANCE);
    const high = Math.min(SIZE.most, Math.max(SIZE.full, height / rows / LEADING));
    return Math.max(SIZE.least, tenth(Math.min(wide, high)));
}

export const rowFor = (size: number): number => Math.max(ROW, Math.floor(size * LEADING));

/** The longest line a panel of this width can show whole. */
export const mostCharacters = (width: number) => Math.floor((width - LEFT - RIGHT) / (SIZE.least * ADVANCE));

export const heightOf = (rows: number, size: number) => HEAD + rows * rowFor(size) + FOOT;

/** Where the panel of an excerpt stands in the room, which lines it shows and at what size. */
export function panel<Piece extends { text: string }>(lit: [number, number], lines: Piece[][], width: number) {
    const start = windowStart(lit, lines.length);
    const shown = lines.slice(start - 1, start - 1 + ROWS);
    const size = sizeFor(Math.max(0, ...shown.map(lengthOf)), width, shown.length);
    const row = rowFor(size);
    const height = heightOf(shown.length, size);
    const top = (ROOM.height - height) / 2;
    const rowTop = (line: number) => top + HEAD + (line - start) * row;
    return { start, shown, size, row, height, top, rowTop };
}

/** The width of each of the two panels of a pair, with room between them for the lines that join them. */
export const PAIR = { width: 840 };

// The lines of the file a diff shows above and below the change, when there is room for so many.
const AROUND = 2;
/** The lines of the file a diff draws: those that are there now, and a few around them when there is room. */
export function diffRows([first, last]: [number, number], before: number, total: number): [number, number] {
    const around = Math.min(AROUND, Math.floor((ROWS - before - (last - first + 1)) / 2));
    return [Math.max(1, first - around), Math.min(total, last + around)];
}
