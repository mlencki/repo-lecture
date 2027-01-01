import { z } from 'zod';
import { diffRows, WIDTH } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { codeLine, file, lines } from '../parts/excerpt.ts';

/** The most lines the file may have there now, and the most that stood there before: together they fit the panel. */
export const AFTER = 8;
export const BEFORE = 5;

export const schema = z
    .strictObject({
        type: z.literal('diff'),
        file,
        lines: lines.describe(`The first and the last line that are there now, counted from 1: at most ${AFTER}.`),
        before: z
            .array(codeLine.max(120))
            .max(BEFORE)
            .describe('The lines that stood there before, with their indentation. Empty when the lines are new.'),
    })
    .refine(({ lines: [first, last] }) => last - first + 1 <= AFTER, {
        error: `at most ${AFTER} lines fit beside the lines before`,
        path: ['lines'],
    });

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines, before }) => [
        { file, lines, width: WIDTH.alone, rows: (total) => diffRows(lines, before.length, total) },
    ],
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'Which lines did this change remove and add?',
    use: 'A fix or a decision visible in a few lines. The scene starts with the old code, then marks the old lines as removed and adds the current lines of the target. Say first what was wrong, then what replaced it.',
    avoid: 'Take the old code from the history of the target, never from a guess. For two designs that were never in the code, use `compare`.',
    example: {
        type: 'diff',
        file: 'src/orders/create.js',
        lines: [10, 11],
        before: ['    await payments.charge(cart);', '    const order = await orders.create(cart);'],
    },
};
