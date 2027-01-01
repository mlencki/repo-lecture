import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines, mono } from '../parts/excerpt.ts';
import { type Rules, rules } from '../parts/rules.ts';

export const VARIABLES = 6;

export const namesOf = (steps: { values: Record<string, string> }[]): string[] => [
    ...new Set(steps.flatMap((step) => Object.keys(step.values))),
];

/** The steps of a run by hand, in the order the lines run. A `walk` has the same. */
export const steps = z
    .array(
        z.strictObject({
            line: z.int().min(1).describe('The line that has just run, inside the excerpt.'),
            values: z
                .record(mono(12).min(1), mono(28))
                .describe(
                    'The variables this line gave a value: a name of at most 12 characters to a value of at most 28. One not named keeps its value.',
                ),
        }),
    )
    .min(2)
    .max(8)
    .describe('In the order the lines run.');

/** Holds steps to their excerpt and to the rows the table has: an issue for each step outside the lines, and for too many variables. */
export function inside([first, last]: [number, number], run: z.infer<typeof steps>, { issue }: Rules) {
    for (const [index, step] of run.entries())
        if (step.line < first || step.line > last)
            issue(`outside the lines ${first} to ${last}`, 'steps', index, 'line');
    const names = namesOf(run);
    if (names.length > VARIABLES) issue(`${names.length} variables; at most ${VARIABLES} fit beside the code`, 'steps');
}

export const schema = z
    .strictObject({
        type: z.literal('trace'),
        file,
        lines: lines.describe('The first and the last line of the excerpt, counted from 1.'),
        steps,
        at: z.int().min(1).describe('The current step, counted from 1.'),
    })
    .superRefine(
        rules((trace, check) => {
            if (trace.at > trace.steps.length) check.issue(`the trace has ${trace.steps.length} steps`, 'at');
            inside(trace.lines, trace.steps, check);
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [windowed(file, lines, WIDTH.withPath)],
    continues: ({ file }, before) => file === before.file,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'How do the values change, step by step?',
    use: 'Following a loop, a recursion or a handler with one concrete input. Repeat the same `steps` in consecutive segments and move `at`: the current line is highlighted, and the table shows the values after it.',
    avoid: 'Do not show values that come neither from a run nor from the lines shown. If there are no values, `code` with a `path` is enough. At most 6 variables.',
    example: {
        type: 'trace',
        file: 'src/orders/create.js',
        lines: [5, 12],
        steps: [
            { line: 6, values: { cart: '{ items: [mug, pen] }' } },
            { line: 7, values: {} },
            { line: 10, values: { order: '{ id: 1, paid: false }' } },
            { line: 11, values: { order: '{ id: 1, paid: true }' } },
        ],
        at: 3,
    },
};
