import { z } from 'zod';
import { ROWS, WIDTH } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

/** The first line, from the top, that one of two runs comes to and the other does not. */
export function partingOf([one, other]: { through: number[] }[]): number | undefined {
    const lines = [...new Set([...one.through, ...other.through])].sort((a, b) => a - b);
    return lines.find((line) => one.through.includes(line) !== other.through.includes(line));
}

/** How much of its way the second run has gone when it comes to the line where the two part: all, if it stops before. */
export function partingShare(runs: { through: number[] }[]): number {
    const parting = partingOf(runs) as number;
    const { through } = runs[1];
    const [from, to] = [through[0], through[through.length - 1]];
    return parting <= from ? 0 : Math.min(1, (parting - from) / Math.max(1, to - from));
}

export const schema = z
    .strictObject({
        type: z.literal('runs'),
        file,
        lines: lines.describe(`The excerpt, at most ${ROWS} lines.`),
        runs: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(20).describe('The case: `The server fails`.'),
                    through: z.array(z.int().min(1)).min(1).max(ROWS).describe('The lines that run, from the top.'),
                    end: z.string().min(1).max(60).describe('How it ends.'),
                }),
            )
            .length(2)
            .describe('The first is drawn while the voice begins, then the second.'),
    })
    .superRefine(
        rules(({ lines: [first, last], runs }, { issue }) => {
            for (const [index, { through }] of runs.entries())
                for (const [place, line] of through.entries()) {
                    const path = ['runs', index, 'through', place];
                    if (line < first || line > last) issue(`outside the lines ${first} to ${last}`, ...path);
                    else if (place > 0 && line <= through[place - 1]) issue('not below the line before it', ...path);
                }
            if (runs.length === 2 && partingOf(runs) === undefined) issue('the two never part', 'runs');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [{ file, lines, width: WIDTH.withPath, rows: () => lines }],
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'Where do these two cases diverge?',
    use: 'The same code with two inputs: one that works and one that does not.',
    avoid: 'For the values at each step, use `trace`. For work that happens in parallel, use `lanes`.',
    example: {
        type: 'runs',
        file: 'src/orders/create.js',
        lines: [5, 13],
        runs: [
            { name: 'An empty cart', through: [6, 7, 8], end: '422, and no order is made' },
            { name: 'A mug in the cart', through: [6, 7, 10, 11, 12], end: '201, with the paid order' },
        ],
    },
};
