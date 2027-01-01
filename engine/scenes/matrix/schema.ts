import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { sameBut } from '../parts/before.ts';
import { ROOM } from '../parts/room.ts';
import { rules } from '../parts/rules.ts';
import type { Sizes } from '../parts/sizes.ts';
import { type Font, type Placed, refuseLong, sizeWithin, warnOfWide, widthOf } from '../parts/text.ts';

type Matrix = { columns: string[]; rows: { name: string; cells: string[] }[] };

export const SIZES = {
    name: { size: 26, line: 48, weight: 600 },
    column: { size: 25, line: 48, weight: 600 },
    cell: { size: 24, line: 32 },
    remark: { size: 27, line: 44 },
    found: { size: 29, line: 44, weight: 600 },
} satisfies Sizes;
const ROUND = 16;
/** Words are drawn smaller when their column is narrow, down to this share of their size. */
const SMALLEST = 0.68;

/** What the names of the rows take, and how wide a column is: as wide as its words need, and no wider than there is room for. */
export function sizesOf({ columns, rows }: Matrix, measure = widthOf) {
    const widest = (texts: string[], font: Font) => Math.max(0, ...texts.map((text) => measure(text, font)));
    const names =
        widest(
            rows.map(({ name }) => name),
            SIZES.name,
        ) + 40;
    const words = Math.max(
        widest(columns, SIZES.column),
        widest(
            rows.flatMap(({ cells }) => cells),
            SIZES.cell,
        ),
    );
    return { names, wide: Math.min(Math.max(200, words + 40), (ROOM.width - names) / columns.length) };
}

export const sizeIn = (wide: number, text: string, font: Font) => sizeWithin(wide - ROUND, text, font);
const smallest = (font: Font): Font => ({ ...font, size: font.size * SMALLEST });

function textsOf(matrix: Matrix, measure = widthOf): Placed[] {
    const room = sizesOf(matrix, measure).wide - ROUND;
    return [
        ...matrix.columns.map((text, index) => ({
            text,
            font: smallest(SIZES.column),
            room,
            path: ['columns', index],
        })),
        ...matrix.rows.flatMap(({ cells }, row) =>
            cells.map((text, place) => ({
                text,
                font: smallest(SIZES.cell),
                room,
                path: ['rows', row, 'cells', place],
            })),
        ),
    ];
}

export const inAll = ({ columns, rows }: Matrix): number[] =>
    columns.flatMap((_, index) => (rows.every(({ cells }) => cells[index] === 'yes') ? [index] : []));

export const schema = z
    .strictObject({
        type: z.literal('matrix'),
        title: z.string().min(1).max(70),
        columns: z.array(z.string().min(1).max(20)).min(2).max(9),
        rows: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(26),
                    cells: z.array(z.string().max(24)).describe('One per column: `yes`, `no`, a few words, or empty.'),
                }),
            )
            .min(2)
            .max(7),
        all: z.literal(true).optional().describe('The tool highlights the columns with `yes` in every row.'),
        at: z.int().min(1).optional().describe('The row being discussed.'),
        column: z.int().min(1).optional().describe('The column. With `at` too: one cell.'),
        note: z.string().min(1).max(100).optional(),
    })
    .superRefine(
        rules((matrix, check) => {
            const { issue, unique, counted } = check;
            const { columns, rows, at, column } = matrix;
            for (const [index, name] of columns.entries()) {
                if (columns.indexOf(name) !== index) issue(`"${name}" is used twice`, 'columns', index);
            }
            unique(
                rows.map(({ name }) => name),
                ['rows'],
                'name',
            );
            for (const [index, { cells }] of rows.entries()) {
                if (cells.length !== columns.length)
                    issue(`${columns.length} columns need ${columns.length} cells`, 'rows', index, 'cells');
            }
            refuseLong((measure) => textsOf(matrix, measure), check);
            counted(at, rows.length, 'row', 'at');
            counted(column, columns.length, 'column', 'column');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: (scene, before) => sameBut(scene, before, 'at', 'column', 'all', 'note') !== undefined,
    warnings: (matrix) => warnOfWide((measure) => textsOf(matrix, measure)),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'Which combinations apply?',
    use: 'Two sets of things against each other: roles and permissions, versions and features, tests and what they cover, states and their flags, groups and members.',
    avoid: 'For things with a few different properties, use `table`. For values that move, use `cells`.',
    example: {
        type: 'matrix',
        title: 'What each request needs',
        columns: ['routes', 'carts', 'store', 'payments'],
        rows: [
            { name: 'a new order', cells: ['yes', 'yes', 'yes', 'yes'] },
            { name: 'an empty cart', cells: ['yes', 'yes', 'no', 'no'] },
        ],
        all: true,
        note: 'What breaks one of these two breaks every request.',
    },
};
