import { z } from 'zod';
import { ROWS, WIDTH } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const depthOf = (blocks: { lines: [number, number] }[], index: number): number =>
    blocks.filter(
        ({ lines: [from, to] }, other) =>
            other !== index && from <= blocks[index].lines[0] && to >= blocks[index].lines[1],
    ).length;

export const schema = z
    .strictObject({
        type: z.literal('blocks'),
        file,
        lines: lines.describe(`The excerpt, at most ${ROWS} lines.`),
        blocks: z
            .array(
                z.strictObject({
                    lines: lines.describe('Inside the excerpt.'),
                    label: z.string().min(1).max(40),
                    note: z.string().min(1).max(56).optional(),
                }),
            )
            .min(1)
            .max(5)
            .describe('In the order of the narration. Two lie one inside the other, or apart.'),
        at: z.int().min(1).optional().describe('The block being discussed.'),
    })
    .superRefine(
        rules(({ lines: [first, last], blocks, at }, { issue, counted }) => {
            for (const [index, { lines }] of blocks.entries()) {
                const [from, to] = lines;
                if (from < first || to > last || to < from)
                    issue(`not inside the lines ${first} to ${last}`, 'blocks', index, 'lines');
                for (const { lines: other } of blocks.slice(0, index)) {
                    if (from === other[0] && to === other[1])
                        issue('the same lines as another block', 'blocks', index, 'lines');
                    else if (
                        (from < other[0] && to >= other[0] && to < other[1]) ||
                        (from > other[0] && from <= other[1] && to > other[1])
                    )
                        issue('it lies partly over another block', 'blocks', index, 'lines');
                }
            }
            counted(at, blocks.length, 'block', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [{ file, lines, width: WIDTH.withPath, rows: () => lines }],
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'What is inside this condition, loop or callback, and what is not?',
    use: 'Nesting that determines what runs: nested callbacks, an `if` without braces, the contents of a transaction or a lock.',
    avoid: 'For notes on individual lines, use `annotate`. For the parts of a long file, use `outline`.',
    example: {
        type: 'blocks',
        file: 'src/orders/create.js',
        lines: [5, 13],
        blocks: [
            { lines: [5, 13], label: 'The handler', note: 'runs once for each request' },
            { lines: [7, 9], label: 'Only for an empty cart', note: 'and then nothing below runs' },
        ],
    },
};
