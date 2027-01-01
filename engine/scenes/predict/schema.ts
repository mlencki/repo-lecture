import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';

export const schema = z
    .strictObject({
        type: z.literal('predict'),
        file,
        lines: lines.describe('The first and the last highlighted line, counted from 1.'),
        given: z.string().min(1).max(80).describe('The input, in words.'),
        outcomes: z.array(z.string().min(1).max(50)).min(2).max(4),
        answer: z.int().min(1).describe('The actual result, counted from 1.'),
        why: z.string().min(1).max(110).describe('One sentence on why; shown with the answer.'),
    })
    .refine((predict) => predict.answer <= predict.outcomes.length, {
        error: 'the answer is not one of the outcomes',
        path: ['answer'],
    })
    .refine(({ outcomes }) => new Set(outcomes).size === outcomes.length, {
        error: 'two outcomes are the same',
        path: ['outcomes'],
    });

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [windowed(file, lines, WIDTH.withPath)],
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'What will this give?',
    use: 'When the viewer sees the code and can run it in their head: a branch, a sum, an order of calls. Say only the input. The next segment (no scene) gives the result and the reason, as with `quiz`.',
    avoid: 'Not if the result depends on something the excerpt does not show, or for more than 15 highlighted lines. For a question without code, use `quiz`.',
    example: {
        type: 'predict',
        file: 'src/orders/store.js',
        lines: [5, 8],
        given: 'A cart with one mug at 12 and two pens at 3 each',
        outcomes: ['An order with a total of 15', 'An order with a total of 18', 'An order with a total of 3'],
        answer: 2,
        why: 'Each price is multiplied by its count before it is added.',
    },
};
