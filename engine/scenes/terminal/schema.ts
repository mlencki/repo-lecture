import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';

export const schema = z.strictObject({
    type: z.literal('terminal'),
    command: mono(90).min(1).describe('What is typed, without the prompt.'),
    // No line is wrapped, so every line is as the program printed it.
    output: z
        .array(mono(100))
        .min(1)
        .max(12)
        .describe('The output, one entry per line. An empty text is an empty line.'),
    exit: z.int().min(0).max(255).optional().describe('The exit status, if the lesson discusses it.'),
});

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'What happens when I run this?',
    use: 'A command the viewer could run, and its output: a test run, a migration, a build. The output appears line by line with the voice. Copy it from a real run, and name that run in `evidence` with the level `ran`.',
    avoid: 'Never invent output. For one request and its response, use `http`. Keep only the lines the voice talks about.',
    example: {
        type: 'terminal',
        command: 'curl -i -X POST localhost:3000/orders',
        output: [
            'HTTP/1.1 422 Unprocessable Entity',
            'Content-Type: application/json; charset=utf-8',
            '',
            '{"error":"Cart is empty"}',
        ],
    },
};
