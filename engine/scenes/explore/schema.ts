import { z } from 'zod';
import { arrows, box, joined } from '../flow/schema.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { boxTexts } from '../parts/graph.ts';
import { rules } from '../parts/rules.ts';
import { warnOfCut } from '../parts/text.ts';

export const ROOM = { width: 1760, height: 500 };

export const schema = z
    .strictObject({
        type: z.literal('explore'),
        nodes: z
            .array(
                z.strictObject({
                    ...box,
                    text: z.string().min(1).max(150).describe('What this part is or does, read when it is opened.'),
                }),
            )
            .min(3)
            .max(7),
        arrows,
    })
    .superRefine(
        rules((explore, check) => {
            const ids = explore.nodes.map((node) => node.id);
            joined(ids, explore.arrows, check);
            check.readable({ ids, links: explore.arrows, shape: 'box', room: ROOM });
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = { warnings: ({ nodes }) => warnOfCut(boxTexts(nodes, 'box')) };

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    skip: true,
    question: 'What is each component?',
    use: 'A `flow` where every box has a text, for a first look at components that can be read in any order. On the page the viewer clicks the boxes. The lesson continues when they press "Go on" or have read them all. Nothing is saved.',
    avoid: 'If the components must be introduced in a fixed order, use `flow` and move `at`. Not for more than a sentence or two per box.',
    example: {
        type: 'explore',
        nodes: [
            {
                id: 'handler',
                label: 'createOrder',
                note: 'src/orders/create.js',
                text: 'Runs once for every post to /orders and calls the other three in turn.',
            },
            {
                id: 'carts',
                label: 'carts',
                note: 'src/carts.js',
                text: 'Gives back the cart of a user, or an empty cart when the user has put nothing in yet.',
            },
            {
                id: 'orders',
                label: 'orders',
                note: 'src/orders/store.js',
                text: 'Copies the cart into an order with a number and a total. The order is not paid yet.',
            },
            {
                id: 'payments',
                label: 'payments',
                note: 'src/payments.js',
                text: 'Stands in for a payment provider: it marks the order as paid.',
            },
        ],
        arrows: [
            { from: 'handler', to: 'carts', label: 'find' },
            { from: 'handler', to: 'orders', label: 'create' },
            { from: 'handler', to: 'payments', label: 'charge' },
        ],
    },
};
