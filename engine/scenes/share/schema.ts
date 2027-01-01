import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('share'),
        title: z.string().min(1).max(60).describe('What the whole is.'),
        unit: z.string().min(1).max(12).optional(),
        whole: z.number().positive().max(999_999_999).describe('All of it, or the limit: parts may go over it.'),
        parts: z
            .array(z.strictObject({ label: z.string().min(1).max(36), value: z.number().positive().max(999_999_999) }))
            .min(1)
            .max(7),
        rest: z.string().min(1).max(36).default('the rest').describe('What the remaining part is.'),
        at: z.int().min(1).optional().describe('The part being discussed.'),
    })
    .superRefine(rules(({ parts, at }, { counted }) => counted(at, parts.length, 'part', 'at')));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'How much of the whole is this?',
    use: 'The parts of one whole: the lines of a file by purpose, a time limit and what uses it up. The numbers must be counted or measured.',
    avoid: 'For numbers that do not add up to a whole, use `chart`.',
    example: {
        type: 'share',
        title: 'The lines of create.js',
        unit: 'lines',
        whole: 13,
        parts: [
            { label: 'imports', value: 3 },
            { label: 'the cart, or the end', value: 4 },
            { label: 'the order and the charge', value: 3 },
        ],
        rest: 'the frame of the function',
        at: 2,
    },
};
