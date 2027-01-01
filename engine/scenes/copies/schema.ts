import { z } from 'zod';
import { WIDTH } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

const ROOM_FOR = 16;

export const schema = z
    .strictObject({
        type: z.literal('copies'),
        rows: z.int().min(1).max(5).default(1).describe('How many lines each copy has.'),
        copies: z
            .array(z.strictObject({ file, line: z.int().min(1).describe('Its first line.') }))
            .min(2)
            .max(8)
            .describe('The tool finds what differs. `rows` + 1 for each copy: at most 16 in all.'),
        total: z.int().min(2).max(9999).optional().describe('How many there are in all.'),
        at: z.int().min(1).optional().describe('The copy being discussed.'),
    })
    .superRefine(
        rules(({ rows, copies, total, at }, { issue, counted }) => {
            if (copies.length * (rows + 1) > ROOM_FOR)
                issue(`${copies.length} copies of ${rows} lines do not fit: fewer of either`, 'copies');
            if (total !== undefined && total < copies.length) issue('fewer than are shown', 'total');
            counted(at, copies.length, 'copy', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ rows, copies }) =>
        copies.map(({ file, line }) => {
            const lines: [number, number] = [line, line + rows - 1];
            return { file, lines, width: WIDTH.alone, rows: () => lines };
        }),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'How do these copies differ?',
    use: 'Code that was copied: the scene highlights what was changed or forgotten.',
    avoid: 'For two places that work together, use `pair`. For one place before and after a change, use `diff`.',
    example: {
        type: 'copies',
        copies: [
            { file: 'src/orders/create.js', line: 1 },
            { file: 'src/orders/create.js', line: 2 },
            { file: 'src/orders/create.js', line: 3 },
        ],
    },
};
