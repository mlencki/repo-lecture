import { z } from 'zod';
import { WIDTH } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { codeLine, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

/** The most lines a step has: with a word under them they fill the room. */
export const MOST = 12;

export const schema = z
    .strictObject({
        type: z.literal('morph'),
        title: z.string().min(1).max(50).describe('The same in every step: it ties them together.'),
        file: z.string().min(1).describe('The file of the target that the code leads to.'),
        code: z
            .array(codeLine)
            .min(1)
            .max(MOST)
            .optional()
            .describe('A step that is not in the target. The stage labels it as such.'),
        lines: lines.optional().describe(`In place of \`code\`: these lines of the file, at most ${MOST}.`),
        note: z.string().min(1).max(110).optional().describe('What this step changes, and why.'),
    })
    .superRefine(
        rules(({ code, lines }, { issue }) => {
            if (Boolean(code) === Boolean(lines)) issue('give either "code" or "lines"', 'code');
            if (lines && lines[1] - lines[0] >= MOST) issue(`at most ${MOST} lines`, 'lines');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => (lines ? [{ file, lines, width: WIDTH.alone, rows: () => lines }] : []),
    written: ({ file, code }) => code && { file, lines: code },
    continues: ({ title }, before) => title === before.title,
    // With lines the excerpt holds the file to the target.
    errors: ({ file, lines }, { refusals }) => (lines ? [] : refusals([file])),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'How does the simple version become this one?',
    use: 'Building up code in 2 to 5 steps, one scene per step, from a naive version to the code of the target. Lines that stay move to their new place, and new lines are highlighted.',
    avoid: 'For an older version of the target, use `diff`.',
    example: {
        type: 'morph',
        title: 'From a cart to an order',
        file: 'src/orders/create.js',
        lines: [5, 13],
        note: 'The order is made before the money is taken.',
    },
};
