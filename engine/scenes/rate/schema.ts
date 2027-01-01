import { z } from 'zod';
import type { Meta } from '../meta.ts';

/** The viewer says how clear the lesson was. Nothing is right or wrong; the answer is kept for whoever plans the course. */
export const schema = z.strictObject({
    type: z.literal('rate'),
    about: z
        .string()
        .min(1)
        .max(90)
        .optional()
        .describe('What was explained, in a few words; shown under the question.'),
});

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    opinion: true,
    question: 'How clear was this?',
    use: 'Once, near the end of a lesson that explained something hard. The answer is saved in `progress.json` under `ratings` and helps to plan the next lessons. Ask it in the narration, in a `general` segment. A video only asks.',
    avoid: 'To test knowledge, use `quiz` or another exercise. Not more than once per lesson.',
    example: { type: 'rate', about: 'How an order is made, from the cart to the charge' },
};
