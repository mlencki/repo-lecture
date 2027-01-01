import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { ROOM } from '../parts/room.ts';
import { type Rules, rules } from '../parts/rules.ts';
import type { Sizes } from '../parts/sizes.ts';
import { columns, type Font, type Placed, refuseLong, warnOfWide, widthOf } from '../parts/text.ts';

export const SIZES = {
    name: { size: 26, line: 40, weight: 600 },
    group: { size: 24, line: 34, weight: 600 },
    note: { size: 24, line: 30 },
    head: { size: 24, line: 34, mono: true },
    value: { size: 28, line: 40, weight: 500, mono: true },
    pointer: { size: 24, line: 38, weight: 600 },
    word: { size: 24, line: 34, weight: 600 },
    remark: { size: 27, line: 44 },
} satisfies Sizes;
const SMALLEST = { value: 18, head: 16, note: 20, pointer: 23 };
const smallest = (name: keyof typeof SMALLEST): Font => ({ ...SIZES[name], size: SMALLEST[name] });

type Row = { name?: string; cells: string[] };

export function gridOf(rows: Row[], measure = widthOf) {
    const places = Math.max(1, ...rows.map(({ cells }) => cells.length));
    const named = Math.max(...rows.map(({ name = '' }) => measure(name, SIZES.name)));
    const names = named && named + 30;
    return { places, names, wide: Math.min(132, (ROOM.width - names) / places) };
}

const place = z.int().min(0);

export const strengthOf = (value: string, { from, to }: { from: number; to: number }) =>
    Math.min(1, Math.max(0, (Number(value) - from) / (to - from)));

type Grid = {
    rows: (Row & { lit: number[] })[];
    heads?: string[];
    groups: { name: string; note?: string; from: number; to: number }[];
    line?: { after: number };
    shade?: { from: number; to: number };
    first: number;
    lit: number[];
    marks: { name: string; at: number }[];
};
type Texts = Pick<Grid, 'rows' | 'heads' | 'groups' | 'marks'>;
/** Whether a place is one of the grid; it is told when it is not. */
type There = (place: number, ...path: (string | number)[]) => boolean;

function textsOf({ rows, heads = [], groups, marks }: Texts, measure = widthOf): Placed[] {
    const { wide } = gridOf(rows, measure);
    const longestOf = (values: string[]) => values.toSorted((one, other) => columns(other) - columns(one))[0] ?? '';
    return [
        ...rows.map(({ cells }, index) => ({
            text: longestOf(cells),
            font: smallest('value'),
            room: wide - 16,
            path: ['rows', index, 'cells'],
        })),
        ...heads.map((text, index) => ({
            text,
            font: smallest('head'),
            room: wide - 6,
            path: ['heads', index],
        })),
        ...groups.flatMap(({ name, note = '', from, to }, index) => {
            const room = (to - from + 1) * wide;
            return [
                { text: name, font: SIZES.group, room, path: ['groups', index, 'name'] },
                { text: note, font: smallest('note'), room, path: ['groups', index, 'note'] },
            ];
        }),
        ...marks.map(({ name }, index) => ({
            text: name,
            font: smallest('pointer'),
            room: wide,
            path: ['marks', index, 'name'],
        })),
    ];
}

function groupRules({ groups, first }: Grid, there: There, { issue }: Rules): void {
    let last = first - 1;
    for (const [index, { from, to }] of groups.entries()) {
        if (there(to, 'groups', index) && (from <= last || to < from))
            issue('not a stretch of places after the one before it', 'groups', index);
        last = to;
    }
}

function shadeRules({ rows, shade }: Grid, { issue }: Rules): void {
    if (!shade) return;
    if (shade.from === shade.to) issue('two different numbers', 'shade');
    if (rows.some(({ cells }) => cells.some((value) => value && !Number.isFinite(Number(value)))))
        issue('every value must be a number', 'shade');
}

function gridRules(grid: Grid, there: There, check: Rules): void {
    const { rows, heads, line, lit, marks } = grid;
    const { issue, unique } = check;
    const { places } = gridOf(rows);
    if (rows.every((row) => !row.cells.length)) issue('all the rows are empty', 'rows');
    if (lit.length) issue('with `rows`, each row has its own', 'lit');
    for (const [index, row] of rows.entries())
        for (const [at, place] of row.lit.entries()) there(place, 'rows', index, 'lit', at);
    unique(
        rows.map(({ name }, index) => name ?? `${index}`),
        ['rows'],
        'name',
    );
    if (heads && heads.length !== places) issue(`${places} places need ${places} names`, 'heads');
    groupRules(grid, there, check);
    shadeRules(grid, check);
    if (line) there(line.after, 'line', 'after');
    for (const [index, { at }] of marks.entries())
        if (marks.findIndex((mark) => mark.at === at) !== index)
            issue('one mark to a place, with `rows`', 'marks', index, 'at');
    refuseLong((measure) => textsOf(grid, measure), check);
}

function rowRules({ heads, groups, line, shade }: Omit<Grid, 'rows'>, { issue }: Rules): void {
    for (const [field, given] of Object.entries({ heads, groups: groups.length, line, shade }))
        if (given) issue('only with `rows`', field);
}

/** Values in their places: one row that moves, or several rows under one another. */
export const schema = z
    .strictObject({
        type: z.literal('cells'),
        title: z.string().min(1).max(70).describe('What it is.'),
        cells: z
            .array(mono(8))
            .min(1)
            .max(12)
            .optional()
            .describe('One row, from the left. An empty text is an empty place.'),
        rows: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(18).optional(),
                    cells: z.array(mono(8)).max(24),
                    lit: z.array(place).max(24).default([]).describe('Its highlighted positions, counted from 0.'),
                }),
            )
            .min(1)
            .max(6)
            .optional()
            .describe('Instead of `cells`. A value that changes is highlighted when it appears.'),
        heads: z
            .array(mono(12).min(1))
            .min(1)
            .max(24)
            .optional()
            .describe('With `rows`: names above the positions, instead of their numbers.'),
        groups: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(24),
                    from: place,
                    to: place,
                    note: z.string().min(1).max(24).optional(),
                }),
            )
            .max(6)
            .default([])
            .describe('With `rows`: positions that belong together.'),
        line: z
            .strictObject({ after: place, label: z.string().min(1).max(30) })
            .optional()
            .describe('With `rows`: how far something has come.'),
        shade: z
            .strictObject({ from: z.number(), to: z.number() })
            .optional()
            .describe('With `rows` of numbers: colour, from none at `from` to full at `to`.'),
        first: z.int().min(0).max(999_999).default(0).describe('The number of the first position.'),
        lit: z
            .array(z.int().min(0))
            .max(12)
            .default([])
            .describe('With `cells`: the highlighted positions, counted from 0.'),
        marks: z
            .array(z.strictObject({ name: z.string().min(1).max(10), at: z.int().min(0) }))
            .max(3)
            .default([])
            .describe('Names that point at a position: head, i.'),
        note: z.string().min(1).max(110).optional().describe('What was just done.'),
    })
    .superRefine(
        rules((scene, check) => {
            const { cells, rows, first, lit, marks } = scene;
            const { issue, unique } = check;
            if (!cells === !rows) return issue('either `cells` or `rows`');
            const { places } = gridOf(rows ?? [{ cells: cells ?? [] }]);
            const there: There = (place, ...path) => {
                const is = place >= first && place < first + places;
                if (!is) issue('there is no such place', ...path);
                return is;
            };
            if (rows) gridRules({ ...scene, rows }, there, check);
            else rowRules(scene, check);
            for (const [index, place] of lit.entries()) there(place, 'lit', index);
            for (const [index, { at }] of marks.entries()) there(at, 'marks', index, 'at');
            unique(
                marks.map(({ name }) => name),
                ['marks'],
                'name',
            );
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ title, rows }, before) => title === before.title && !rows === !before.rows,
    warnings: ({ rows, ...scene }) => (rows ? warnOfWide((measure) => textsOf({ ...scene, rows }, measure)) : []),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What is in each position of a row or a grid, and how does it move?',
    use: 'Values in positions: a queue, a sort, a buffer. With `rows`, a grid: copies that must match, bits and a mask, weights. Use one scene per step with the same `title`, and the changes are animated.',
    avoid: 'For variables next to code, use `trace`. For records, use `journey`. For yes and no by name, use `matrix`.',
    example: {
        type: 'cells',
        title: 'Orders waiting to be charged',
        cells: ['#7', '#8', '#9'],
        first: 0,
        lit: [2],
        marks: [
            { name: 'next', at: 0 },
            { name: 'last', at: 2 },
        ],
        note: 'A new order goes to the end; the one that waits longest is charged next.',
    },
};
