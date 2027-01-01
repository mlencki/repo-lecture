import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

const point = z.tuple([z.number().min(-999_999_999).max(999_999_999), z.number().min(-999_999_999).max(999_999_999)]);

export const schema = z
    .strictObject({
        type: z.literal('plot'),
        title: z.string().min(1).max(70),
        x: z.string().min(1).max(30).describe('The horizontal axis, with its unit: `seconds`.'),
        y: z.string().min(1).max(30).describe('The vertical axis.'),
        curves: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(22),
                    points: z.array(point).min(2).max(60).describe('Pairs of x and y, x growing.'),
                }),
            )
            .min(1)
            .max(3),
        marks: z
            .array(z.strictObject({ x: z.number(), y: z.number(), label: z.string().min(1).max(34) }))
            .max(3)
            .default([])
            .describe('Points worth a comment.'),
        limit: z
            .strictObject({ y: z.number(), label: z.string().min(1).max(30) })
            .optional()
            .describe('A level drawn across.'),
        at: z.int().min(1).optional().describe('The line being discussed.'),
    })
    .superRefine(
        rules(({ curves, at }, { issue, counted }) => {
            for (const [index, { points }] of curves.entries())
                for (const [place, [x]] of points.entries())
                    if (place > 0 && x <= points[place - 1][0])
                        issue('x does not grow', 'curves', index, 'points', place);
            counted(at, curves.length, 'line', 'at');
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'How does a number grow or fall?',
    use: 'A number over time, size or steps, and two cases that diverge. Say whether the values are measured or calculated.',
    avoid: 'For a few separate numbers, use `chart`. For events without a number, use `timeline`.',
    example: {
        type: 'plot',
        title: 'What a cart of mugs at 8 each costs',
        x: 'mugs in the cart',
        y: 'total of the order',
        curves: [
            {
                name: 'the total',
                points: [
                    [0, 0],
                    [1, 8],
                    [2, 16],
                    [3, 24],
                    [4, 32],
                ],
            },
        ],
        marks: [{ x: 0, y: 0, label: 'refused with 422' }],
    },
};
