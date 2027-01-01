import { z } from 'zod';
import { firstRows, outside, WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { said } from '../parts/cues.ts';
import { shapeOf } from '../parts/filemap.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('outline'),
        file: z.string().min(1).describe('A path inside the target.'),
        parts: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(40).describe('A function, a class, or what the lines are for.'),
                    lines: z
                        .tuple([z.int().min(1), z.int().min(1)])
                        .describe('The first and the last line of the part.'),
                    note: z.string().min(1).max(80).optional(),
                    said,
                }),
            )
            .min(2)
            .max(8)
            .describe('From the top, without overlaps. They do not have to cover the whole file.'),
        at: z.int().min(1).optional().describe('The part being discussed, counted from 1.'),
    })
    .superRefine(
        rules(({ parts, at }, { issue, counted }) => {
            for (const [index, { lines }] of parts.entries()) {
                if (lines[1] < lines[0]) issue('the last line is before the first', 'parts', index, 'lines');
                else if (index > 0 && lines[0] <= parts[index - 1].lines[1])
                    issue('it begins before the part above it ends', 'parts', index, 'lines');
            }
            counted(at, parts.length, 'part', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, parts }) =>
        parts.map((part) => ({ ...windowed(file, firstRows(part.lines), WIDTH.withPath), extra: true })),
    listed: ({ parts }) => parts,
    errors({ file, parts }, { linesOf }) {
        const lines = linesOf(file);
        return typeof lines === 'string'
            ? [lines]
            : parts.flatMap((part) => outside(part.lines, file, lines.length) ?? []);
    },
    film({ file }, { shapes }, { linesOf }) {
        shapes[file] ??= shapeOf(linesOf(file));
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'How is this file structured?',
    use: 'Before the lesson goes into a long file: its real structure and the purpose of each part. Move `at` from part to part. The viewer can click a part to read its first lines.',
    avoid: 'Not for a file short enough to read in full. For the files of a folder, use `tree`.',
    example: {
        type: 'outline',
        file: 'src/orders/create.js',
        parts: [
            { name: 'What it needs', lines: [1, 3], note: 'carts, payments and the store of orders' },
            { name: 'The cart, or the end', lines: [6, 9], note: 'an empty cart is refused here' },
            { name: 'The order and the charge', lines: [10, 12] },
        ],
        at: 2,
    },
};
