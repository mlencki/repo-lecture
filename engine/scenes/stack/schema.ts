import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';

export const schema = z
    .strictObject({
        type: z.literal('stack'),
        frames: z
            .array(
                z.strictObject({
                    name: mono(30).min(1),
                    place: z.string().min(1).max(40).optional().describe('Where it is: a file, or a file and a line.'),
                }),
            )
            .min(2)
            .max(6)
            .describe('From the first call, at the bottom, to the deepest: each is called by the one before.'),
        at: z.int().min(1).describe('How many of the frames are on the stack now.'),
    })
    .refine(({ frames, at }) => at <= frames.length, { error: 'more than there are frames', path: ['at'] });

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Who called whom, and how deep are we?',
    use: 'A chain of calls that the voice follows down and back up: middleware around a handler, a recursion, an error passed up to the callers. Repeat the same `frames` in consecutive segments and move `at`: the stack grows and shrinks.',
    avoid: 'For messages between participants, use `sequence`. For components that only depend on each other, use `flow`.',
    example: {
        type: 'stack',
        frames: [
            { name: "routes.post('/orders')", place: 'src/routes.js:6' },
            { name: 'createOrder', place: 'src/orders/create.js:5' },
            { name: 'orders.create', place: 'src/orders/store.js:5' },
            { name: 'cart.items.reduce', place: 'src/orders/store.js:6' },
        ],
        at: 3,
    },
};
