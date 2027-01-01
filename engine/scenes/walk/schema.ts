import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';
import { inside, steps } from '../trace/schema.ts';

export const schema = z
    .strictObject({
        type: z.literal('walk'),
        file,
        lines: lines.describe('The first and the last line of the excerpt, counted from 1.'),
        steps: steps.min(3),
    })
    .superRefine(rules((walk, check) => inside(walk.lines, walk.steps, check)));

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [windowed(file, lines, WIDTH.withPath)],
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    skip: true,
    question: 'What happens next?',
    use: 'A `trace` controlled by the viewer, for a handler or a loop they should run in their head with one input. "Next step" highlights the next line and shows the values after it. Name only the input. The next segment can say how it ends. Nothing is saved.',
    avoid: 'If the voice has something to say at each step, use `trace`. To ask for the result, use `predict`.',
    example: {
        type: 'walk',
        file: 'src/orders/create.js',
        lines: [5, 12],
        steps: [
            { line: 6, values: { cart: '{ items: [mug, pen] }' } },
            { line: 7, values: {} },
            { line: 10, values: { order: '{ id: 1, paid: false }' } },
            { line: 11, values: { order: '{ id: 1, paid: true }' } },
        ],
    },
};
