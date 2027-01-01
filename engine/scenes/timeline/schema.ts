import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('timeline'),
        events: z
            .array(
                z.strictObject({
                    time: z.string().min(1).max(12).describe('When: `02:00`, `+5 s`, `retry 2`.'),
                    label: z.string().min(1).max(28),
                    note: z.string().min(1).max(44).optional(),
                }),
            )
            .min(2)
            .max(6)
            .describe('In order of time, drawn at even distances.'),
        at: z.int().min(1).optional().describe('The current event, counted from 1.'),
    })
    .superRefine(rules(({ events, at }, { counted }) => counted(at, events.length, 'event', 'at')));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What happens when?',
    use: 'Events at different times: a scheduled job, retries, the lifetime of a request or a token. With `at`, all events are visible and the marker moves over consecutive segments.',
    avoid: 'For who sends what to whom, use `sequence`. For the states of something, use `state`. The distances do not represent durations.',
    example: {
        type: 'timeline',
        events: [
            { time: 'on start', label: 'The server listens', note: 'src/app.js' },
            { time: 'request', label: 'The route is matched', note: 'src/routes.js' },
            { time: 'await 1', label: 'The cart is found', note: 'carts.find' },
            { time: 'await 2', label: 'The order is created', note: 'orders.create' },
            { time: 'await 3', label: 'The order is charged', note: 'payments.charge' },
        ],
        at: 4,
    },
};
