import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

/** How many are there after each time: what was there, what was added, less what was taken away. */
export function heightsOf(times: { added: number; removed: number }[]): number[] {
    let there = 0;
    return times.map(({ added, removed }) => {
        there += added - removed;
        return there;
    });
}

export const schema = z
    .strictObject({
        type: z.literal('pileup'),
        title: z.string().min(1).max(70).describe('What is counted.'),
        level: z
            .strictObject({
                at: z.int().min(0).max(24),
                under: z.string().min(1).max(16).describe('`of use`, `served`.'),
                over: z.string().min(1).max(16).describe('`left behind`, `waiting`.'),
            })
            .optional()
            .describe('How many there should or can be: those above the limit are highlighted.'),
        times: z
            .array(
                z.strictObject({
                    label: z.string().min(1).max(16),
                    added: z.int().min(0).max(24),
                    removed: z.int().min(0).max(24).default(0),
                }),
            )
            .min(2)
            .max(8)
            .describe('In order. The tool adds them up: from 0 to 24.'),
        at: z.int().min(1).optional().describe('The step being discussed.'),
    })
    .superRefine(
        rules(({ times, at }, { issue, counted }) => {
            for (const [index, height] of heightsOf(times).entries())
                if (height < 0 || height > 24) issue(`${height} would be there: from 0 to 24`, 'times', index);
            counted(at, times.length, 'time', 'at');
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'How many are there after each step?',
    use: 'Things that are added and removed: a leak, a queue that fills up, a pool that runs out, a limit.',
    avoid: 'For a measured number, use `plot`. For who still holds something, use `holders`.',
    example: {
        type: 'pileup',
        title: 'Orders in the memory of the shop, if it kept them',
        level: { at: 1, under: 'just answered', over: 'left behind' },
        times: [
            { label: '1 request', added: 1 },
            { label: '2 requests', added: 1 },
            { label: '5 requests', added: 3 },
        ],
    },
};
