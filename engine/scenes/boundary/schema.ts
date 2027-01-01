import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('boundary'),
        zones: z
            .array(z.strictObject({ name: z.string().min(1).max(24), note: z.string().min(1).max(36).optional() }))
            .min(2)
            .max(4)
            .describe('From the outside in: browser, server, database.'),
        ways: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(50).describe('Who arrives, and how.'),
                    stops: z
                        .array(
                            z.strictObject({
                                zone: z.int().min(1).max(4),
                                label: z.string().min(1).max(30),
                                gate: z
                                    .string()
                                    .min(1)
                                    .max(10)
                                    .optional()
                                    .describe('What is at this point: `check`, `cache`, `limit`.'),
                            }),
                        )
                        .min(1)
                        .max(4)
                        .describe('Its stops, inward.'),
                }),
            )
            .min(1)
            .max(3),
        at: z.int().min(1).optional().describe('The path being discussed.'),
    })
    .superRefine(
        rules(({ zones, ways, at }, { issue, counted }) => {
            for (const [index, { stops }] of ways.entries())
                for (const [place, { zone }] of stops.entries()) {
                    const path = ['ways', index, 'stops', place, 'zone'];
                    if (zone > zones.length) issue('there is no such zone', ...path);
                    else if (place > 0 && zone <= stops[place - 1].zone)
                        issue('not further in than the stop before it', ...path);
                }
            counted(at, ways.length, 'way', 'at');
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'How far does it get, and what stops it?',
    use: 'Paths through the same zones that end differently: allowed or bypassing the check; served from the cache or not; rejected at the limit.',
    avoid: 'For the messages between them, use `sequence`. If something also happens on the way out, use `wrap`.',
    example: {
        type: 'boundary',
        zones: [{ name: 'The caller' }, { name: 'The handler', note: 'create.js' }, { name: 'The payment' }],
        ways: [
            {
                name: 'A cart with a mug',
                stops: [
                    { zone: 1, label: 'POST /orders' },
                    { zone: 2, label: 'something in it?', gate: 'check' },
                    { zone: 3, label: 'charge' },
                ],
            },
            {
                name: 'An empty cart',
                stops: [
                    { zone: 1, label: 'POST /orders' },
                    { zone: 2, label: 'refused with 422', gate: 'check' },
                ],
            },
        ],
    },
};
