import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('sieve'),
        rule: z.string().min(1).max(60).describe('What the rule lets through.'),
        items: z
            .array(
                z.strictObject({
                    in: mono(20).min(1),
                    out: mono(20).min(1).optional().describe('The output. Leave it out if there is none.'),
                    why: z.string().min(1).max(40).optional(),
                }),
            )
            .min(1)
            .max(6)
            .describe('In the order of the narration. The tool highlights what is lost on the way.'),
        at: z.int().min(1).optional().describe('The item being discussed.'),
    })
    .superRefine(rules(({ items, at }, { counted }) => counted(at, items.length, 'item', 'at')));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What gets through, and what is rejected?',
    use: 'A filter, a validation, input sanitising: a few real values, one of them rejected by mistake.',
    avoid: 'For rows of a table, use `query`. For a record that changes in several steps, use `journey`.',
    example: {
        type: 'sieve',
        rule: 'a cart with something in it',
        items: [
            { in: 'mug, pen', out: 'mug, pen', why: 'becomes an order' },
            { in: '(empty)', why: '422' },
        ],
    },
};
