import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('zoom'),
        levels: z
            .array(
                z.strictObject({
                    label: z.string().min(1).max(28),
                    note: z.string().min(1).max(44).optional(),
                    beside: z
                        .array(z.string().min(1).max(20))
                        .min(1)
                        .max(3)
                        .optional()
                        .describe(
                            'A few other things at the same level, drawn dimmed next to it. Not on the outermost level.',
                        ),
                }),
            )
            .min(2)
            .max(4)
            .describe('From the outermost inward: the repository, a folder, a file, a function.'),
        at: z.int().min(1).describe('The level in focus, counted from 1. The levels inside it are not drawn yet.'),
    })
    .superRefine(
        rules(({ levels, at }, { issue }) => {
            if (at > levels.length) issue(`there are ${levels.length} levels`, 'at');
            if (levels[0]?.beside) issue('the outermost level stands alone', 'levels', 0, 'beside');
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Where does this fit in the whole?',
    use: 'Locating a file or a function before showing its code. Start with `at` on the whole and move it inward over consecutive segments.',
    avoid: 'For what calls what, use `flow`. For a few files among their neighbours, use `tree`.',
    example: {
        type: 'zoom',
        levels: [
            { label: 'shop', note: 'the repository' },
            {
                label: 'src/orders',
                note: 'everything about an order',
                beside: ['src/carts.js', 'src/payments.js', 'src/routes.js'],
            },
            { label: 'create.js', note: 'the handler of POST /orders', beside: ['store.js'] },
            { label: 'createOrder', note: 'lines 5 to 13' },
        ],
        at: 4,
    },
};
