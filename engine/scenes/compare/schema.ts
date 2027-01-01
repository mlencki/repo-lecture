import { z } from 'zod';
import type { Meta } from '../meta.ts';

const side = z.strictObject({
    heading: z.string().min(1).max(40),
    points: z.array(z.string().min(1).max(80)).min(1).max(5),
});

export const schema = z.strictObject({
    type: z.literal('compare'),
    left: side,
    right: side,
    verdict: z.string().min(1).max(100).optional().describe('The conclusion from the two, shown last.'),
});

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Teaching',
    question: 'Why this way and not the other?',
    use: 'When the code made a choice and the lesson explains it: the rejected option on the left, the chosen one on the right, and the reason as the verdict.',
    avoid: 'For two versions of code, use `diff`, or `morph` for steps. For more than two things, use `table`.',
    example: {
        type: 'compare',
        left: {
            heading: 'Charge first',
            points: ['Money is taken before the order exists', 'A failure afterwards needs a refund'],
        },
        right: {
            heading: 'Create first',
            points: ['The order exists before any money moves', 'A failed payment leaves an unpaid order'],
        },
        verdict: 'The shop creates first: an unpaid order is easier to mend than a payment without one.',
    },
};
