import { z } from 'zod';
import type { Meta } from '../meta.ts';

export const schema = z
    .strictObject({
        type: z.literal('quiz'),
        question: z.string().min(1).max(120),
        options: z.array(z.string().min(1).max(70)).min(2).max(4),
        answer: z.int().min(1).describe('The right option, counted from 1.'),
        why: z.string().min(1).max(140).optional().describe('One sentence on why; shown with the answer.'),
    })
    .refine((quiz) => quiz.answer <= quiz.options.length, {
        error: 'the answer is not one of the options',
        path: ['answer'],
    })
    .refine(({ options }) => new Set(options).size === options.length, {
        error: 'two options are the same',
        path: ['options'],
    });

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'Did I understand what I just saw?',
    use: 'After an excerpt with a clear point to test. Say only the question: the lesson stops and waits for the viewer to choose (a video shows the answer). The next segment, with no scene, gives the answer.',
    avoid: 'Not if the lesson has not shown the answer yet, and not more than once in a lesson of a few minutes.',
    example: {
        type: 'quiz',
        question: 'What does a customer with an empty cart get?',
        options: ['An order with no items', 'An error with status 422', 'A charge of zero'],
        answer: 2,
        why: 'The handler checks the cart before it creates anything.',
    },
};
