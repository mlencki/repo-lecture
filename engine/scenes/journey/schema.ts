import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('journey'),
        stops: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(22).describe('What the record is here: the request body, the row.'),
                    note: z.string().min(1).max(36).optional(),
                    fields: z
                        // A name and a value each fit one line of a card in the monospace font.
                        .array(z.strictObject({ name: mono(18).min(1), value: mono(26) }))
                        .min(1)
                        .max(6)
                        .describe(
                            'A field that is new at a stop, or has another value than when it was last shown, is marked.',
                        ),
                }),
            )
            .min(2)
            .max(4),
        at: z
            .int()
            .min(1)
            .optional()
            .describe('The stop the record is at, counted from 1. The stops after it are not drawn yet.'),
    })
    .superRefine(
        rules(({ stops, at }, { unique, counted }) => {
            counted(at, stops.length, 'stop', 'at');
            for (const [index, stop] of stops.entries())
                unique(
                    stop.fields.map((field) => field.name),
                    ['stops', index, 'fields'],
                    'name',
                );
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What does this data look like at each step?',
    use: 'Following one concrete record through the code: what comes in, how it is transformed, what is stored, what is returned. Move `at` over consecutive segments and keep the same example values.',
    avoid: 'For the components without the data, use `flow`. For one request and its response, use `http`. Show only the fields that change, not all of them.',
    example: {
        type: 'journey',
        stops: [
            { name: 'The request', note: 'POST /orders', fields: [{ name: 'user.id', value: '7' }] },
            {
                name: 'The cart',
                note: 'src/carts.js',
                fields: [
                    { name: 'userId', value: '7' },
                    { name: 'items', value: '[mug, pen]' },
                ],
            },
            {
                name: 'The order',
                note: 'src/orders/store.js',
                fields: [
                    { name: 'id', value: '1' },
                    { name: 'userId', value: '7' },
                    { name: 'items', value: '[mug, pen]' },
                    { name: 'total', value: '30' },
                    { name: 'paid', value: 'false' },
                ],
            },
            {
                name: 'The charged order',
                note: 'src/payments.js',
                fields: [
                    { name: 'id', value: '1' },
                    { name: 'userId', value: '7' },
                    { name: 'items', value: '[mug, pen]' },
                    { name: 'total', value: '30' },
                    { name: 'paid', value: 'true' },
                ],
            },
        ],
        at: 4,
    },
};
