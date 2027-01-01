import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('chart'),
        title: z.string().min(1).max(60).optional().describe('What is counted.'),
        unit: z.string().min(1).max(12).optional().describe('Printed after every number: ms, lines.'),
        bars: z
            .array(
                z.strictObject({
                    label: z.string().min(1).max(28),
                    // Printed with at most two places after the point, so the longest number is known.
                    value: z.number().min(0).max(999_999_999),
                }),
            )
            .min(2)
            .max(8)
            .describe('From the top. The largest number is the longest bar.'),
        at: z.int().min(1).optional().describe('The bar being discussed, counted from 1: it alone keeps its colour.'),
    })
    .refine(({ bars }) => bars.some((bar) => bar.value > 0), {
        error: 'at least one number must be above zero',
        path: ['bars'],
    })
    .superRefine(rules(({ bars, at }, { counted }) => counted(at, bars.length, 'bar', 'at')));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'How much, compared with what?',
    use: 'A few measured numbers in the same unit that are worth comparing: times, sizes, counts. Keep the scene and move `at` to the bar being discussed. The numbers must come from a run or a count, never from a guess.',
    avoid: 'For numbers in different units, or exact values to look up, use `table`.',
    example: {
        type: 'chart',
        title: 'Lines in each file of the shop',
        unit: 'lines',
        bars: [
            { label: 'src/orders/create.js', value: 13 },
            { label: 'src/orders/store.js', value: 9 },
            { label: 'src/carts.js', value: 8 },
            { label: 'src/payments.js', value: 7 },
            { label: 'src/app.js', value: 7 },
            { label: 'src/routes.js', value: 6 },
        ],
        at: 1,
    },
};
