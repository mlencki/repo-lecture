import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('match'),
        question: z.string().min(1).max(100),
        pairs: z
            .array(
                z.strictObject({
                    left: z.string().min(1).max(40).describe('A file, a status, a name.'),
                    right: z.string().min(1).max(90).describe('What it does or means.'),
                }),
            )
            .min(3)
            .max(5)
            .describe('The correct pairs. The right side is shown shuffled.'),
    })
    .superRefine(
        rules(({ pairs }, { unique }) => {
            for (const side of ['left', 'right'] as const)
                unique(
                    pairs.map((pair) => pair[side]),
                    ['pairs'],
                    side,
                );
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'Can I match each of these with what it does?',
    use: 'After several files, statuses or names were shown, each with its own purpose. The viewer matches the pairs. Say only the question. The next segment (no scene) gives the pairs.',
    avoid: 'Not if one description fits two items, or for things the lesson has not shown. For steps in time, use `order`.',
    example: {
        type: 'match',
        question: 'Which file does what when an order is made?',
        pairs: [
            { left: 'src/routes.js', right: 'Sends a post to /orders on to the handler' },
            { left: 'src/carts.js', right: 'Finds the cart of the customer' },
            { left: 'src/orders/store.js', right: 'Makes the order: a copy of the cart with a total' },
            { left: 'src/payments.js', right: 'Marks the order as paid' },
        ],
    },
};
