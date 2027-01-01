import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('sequence'),
        parties: z.array(z.string().min(1).max(18)).min(2).max(4).describe('From left to right.'),
        messages: z
            .array(
                z.strictObject({
                    from: z.int().min(1).describe('The party that sends, counted from 1.'),
                    to: z
                        .int()
                        .min(1)
                        .describe('The party that receives. The same party: something it does by itself.'),
                    text: z.string().min(1).max(40),
                    reply: z.boolean().optional().describe('True for an answer; it is drawn with a broken line.'),
                }),
            )
            .min(1)
            .max(7),
    })
    .superRefine(
        rules((exchange, { issue }) => {
            for (const [index, message] of exchange.messages.entries())
                for (const end of ['from', 'to'] as const)
                    if (message[end] > exchange.parties.length)
                        issue(`there are ${exchange.parties.length} parties`, 'messages', index, end);
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Who sends what to whom, and in which order?',
    use: 'An exchange over time between a few participants: a browser, the application, another service, a queue. Use one message for each thing the voice says. They appear one by one.',
    avoid: 'For calls inside one file, use `code` with a `path`. Do not include a message that is not in the target or its documentation.',
    example: {
        type: 'sequence',
        parties: ['Browser', 'Shop', 'Payments'],
        messages: [
            { from: 1, to: 2, text: 'POST /orders' },
            { from: 2, to: 2, text: 'create the order' },
            { from: 2, to: 3, text: 'charge' },
            { from: 2, to: 1, text: '201 with the order', reply: true },
        ],
    },
};
