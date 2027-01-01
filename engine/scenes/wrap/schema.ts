import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

const does = z.string().min(1).max(30).optional();

export const schema = z
    .strictObject({
        type: z.literal('wrap'),
        call: z.string().min(1).max(30).describe('What goes in.'),
        layers: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(24),
                    before: does.describe('What it does on the way in.'),
                    after: does.describe('And on the way out.'),
                }),
            )
            .min(1)
            .max(4)
            .describe('From the outermost in.'),
        core: z.string().min(1).max(30).describe('What is in the middle.'),
        answer: z.string().min(1).max(30).describe('What comes out.'),
        turns: z
            .int()
            .min(1)
            .optional()
            .describe('The layer, counted from 1, that responds itself, so the call goes no further in.'),
    })
    .superRefine(
        rules(({ layers, turns }, { counted }) => {
            counted(turns, layers.length, 'layer', 'turns');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ layers, core }, before) =>
        JSON.stringify([layers, core]) === JSON.stringify([before.layers, before.core]),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What does the call pass through on its way in and out?',
    use: 'Middleware, decorators, interceptors. The call moves with the voice. Then show the same scene with `turns` for a call that is stopped on the way.',
    avoid: 'For calls that are not wrapped in each other, use `stack`. For the parts of a system, use `layers`.',
    example: {
        type: 'wrap',
        call: 'POST /orders',
        layers: [
            { name: 'the router', before: 'finds the handler', after: 'sends the answer' },
            { name: 'the check', before: 'is there an item?' },
        ],
        core: 'create the order',
        answer: 'the order, paid',
    },
};
