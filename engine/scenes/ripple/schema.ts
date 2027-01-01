import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

type Told = { before?: string; now?: string; hit?: true };
/** Whether a change does something to one it reaches: its value is another, or the lesson says so. */
export const isHit = ({ before, now, hit }: Told) => (before === undefined ? hit === true : before !== now);

export const schema = z
    .strictObject({
        type: z.literal('ripple'),
        change: z.string().min(1).max(44).describe('What has changed.'),
        told: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(20),
                    note: z.string().min(1).max(26).optional().describe('What it checks, uses, or is.'),
                    before: mono(14).min(1).optional().describe('With `now`: the tool compares them.'),
                    now: mono(14).min(1).optional(),
                    hit: z.literal(true).optional().describe('Without values: it is one of those affected.'),
                }),
            )
            .min(2)
            .max(7)
            .describe('All with values, or all without.'),
        does: z.string().min(1).max(14).default('acts').describe('What it means for those: `renders`, `breaks`.'),
        rest: z.string().min(1).max(14).default('nothing to do').describe('And for the others.'),
    })
    .superRefine(
        rules(({ told }, { issue, unique }) => {
            for (const [index, { before, now, hit }] of told.entries()) {
                const wrong = (message: string) => issue(message, 'told', index);
                if ((before === undefined) !== (now === undefined)) wrong('both `before` and `now`, or neither');
                else if (before !== undefined && hit) wrong('with values the tool sees by itself whether it is hit');
                else if ((before === undefined) !== (told[0].before === undefined))
                    wrong('all have values, or none has');
            }
            unique(
                told.map(({ name }) => name),
                ['told'],
                'name',
            );
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What does this change affect?',
    use: 'One change that affects many: subscribers that compare values, callers of a function, readers of a file.',
    avoid: 'For who calls whom, use `flow`. For a chain where each failure causes the next, use `domino`.',
    example: {
        type: 'ripple',
        change: 'The order is paid',
        told: [
            { name: 'the receipt', note: 'looks at paid', before: 'false', now: 'true' },
            { name: 'the total', note: 'looks at total', before: '30', now: '30' },
            { name: 'the list', note: 'looks at items', before: 'mug, pen', now: 'mug, pen' },
        ],
        does: 'is redrawn',
    },
};
