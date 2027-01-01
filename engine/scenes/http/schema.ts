import { z } from 'zod';
import { spaced } from '../code/layout.ts';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { columns } from '../parts/text.ts';

// What fits a panel in the monospace font: no line is wrapped, so every line is as its sender wrote it.
const line = mono(54).min(1);
const body = z
    .string()
    .overwrite(spaced)
    .refine((text) => text.split('\n').length <= 10 && text.split('\n').every((each) => columns(each) <= 54), {
        error: 'at most 10 lines of at most 54 characters',
    })
    .describe('At most 10 lines of at most 54 characters.');

/** A request and the response it gets: the request first, the response when the voice is half through. */
export const schema = z.strictObject({
    type: z.literal('http'),
    request: z.strictObject({
        method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
        path: mono(46).min(1),
        headers: z.array(line).max(4).optional().describe('Only the headers the lesson discusses, as `Name: value`.'),
        body: body.optional(),
    }),
    response: z.strictObject({
        status: z.int().min(100).max(599),
        headers: z.array(line).max(4).optional(),
        body: body.optional(),
    }),
});

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What is sent over the network, and what comes back?',
    use: 'Showing an endpoint from the outside, before or after its code: one request and its response, with only the headers and fields that matter.',
    avoid: 'For an exchange between several participants, use `sequence`. Do not invent a response: write only what the code in the lesson would send.',
    example: {
        type: 'http',
        request: { method: 'POST', path: '/orders', headers: ['Authorization: Bearer …'] },
        response: { status: 422, body: '{\n  "error": "Cart is empty"\n}' },
    },
};
