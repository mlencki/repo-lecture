import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('cycle'),
        steps: z
            .array(
                z.strictObject({
                    label: z.string().min(1).max(20),
                    note: z.string().min(1).max(26).optional().describe('A file, a function, or a few words.'),
                }),
            )
            .min(3)
            .max(7)
            .describe('In order, clockwise from the top. The last leads to the first.'),
        centre: z
            .string()
            .min(1)
            .max(44)
            .optional()
            .describe('What repeats, or how often: "every 5 s, until it is stopped".'),
        at: z
            .int()
            .min(1)
            .optional()
            .describe('The current step, counted from 1. Without it, the marker goes round once with the voice.'),
    })
    .superRefine(rules(({ steps, at }, { counted }) => counted(at, steps.length, 'step', 'at')));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What repeats again and again?',
    use: 'When the loop is the point: an event loop, a worker, polling, retries. Without `at`, the marker goes round once with the voice.',
    avoid: 'For steps with an end, use `flow`. For several paths between states, use `state`.',
    example: {
        type: 'cycle',
        steps: [
            { label: 'A request comes', note: 'src/app.js' },
            { label: 'The route is found', note: 'src/routes.js' },
            { label: 'The handler runs', note: 'createOrder' },
            { label: 'An answer is sent', note: 'res.json' },
        ],
        centre: 'once for every request',
    },
};
