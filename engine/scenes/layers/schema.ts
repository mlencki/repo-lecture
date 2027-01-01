import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('layers'),
        layers: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(28),
                    note: z.string().min(1).max(54).optional(),
                    inside: z
                        .array(z.string().min(1).max(20))
                        .min(1)
                        .max(4)
                        .optional()
                        .describe('A few things it contains.'),
                }),
            )
            .min(2)
            .max(5)
            .describe('From the top down.'),
        at: z.int().min(1).optional().describe('The current layer, counted from 1.'),
    })
    .superRefine(rules(({ layers, at }, { counted }) => counted(at, layers.length, 'layer', 'at')));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Which layers does the system have, and which one are we in?',
    use: 'A system built in layers, each talking only to the next: interface, handlers, domain, storage. Without `at`, the layers appear with the voice. With it, move it over segments as the lesson goes deeper.',
    avoid: 'For components that call each other freely, use `flow`. For one thing inside another, use `zoom`.',
    example: {
        type: 'layers',
        layers: [
            { name: 'Routing', note: 'which address goes to which handler', inside: ['routes.js'] },
            { name: 'Handlers', note: 'one function for each kind of request', inside: ['orders/create.js'] },
            {
                name: 'Stores and services',
                note: 'where data is kept and money is taken',
                inside: ['carts.js', 'orders/store.js', 'payments.js'],
            },
        ],
        at: 2,
    },
};
