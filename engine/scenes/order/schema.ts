import { z } from 'zod';
import type { Meta } from '../meta.ts';

export const schema = z
    .strictObject({
        type: z.literal('order'),
        question: z.string().min(1).max(100),
        steps: z
            .array(z.string().min(1).max(60))
            .min(3)
            .max(6)
            .describe('In the correct order. The scene shuffles them, always in the same way.'),
    })
    .refine(({ steps }) => new Set(steps).size === steps.length, { error: 'two steps are the same', path: ['steps'] });

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'In which order does this happen?',
    use: 'After a flow, a sequence or a handler whose order matters and was shown. The viewer clicks the steps in order. Say only the question. The next segment (no scene) gives the order.',
    avoid: 'Not for steps that could happen in a different order, or that the lesson has not shown. For a single choice, use `quiz`.',
    example: {
        type: 'order',
        question: 'In which order does the handler work on a cart with items?',
        steps: [
            'Find the cart of the customer',
            'Check that the cart is not empty',
            'Create the order from the cart',
            'Charge the payment',
            'Answer with status 201',
        ],
    },
};
