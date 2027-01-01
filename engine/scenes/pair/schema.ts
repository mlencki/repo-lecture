import { z } from 'zod';
import { PAIR } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const LINES = 12;

const side = z.strictObject({
    file,
    lines: lines.describe(`The first and the last line shown: at most ${LINES}.`),
});

export const schema = z
    .strictObject({
        type: z.literal('pair'),
        left: side,
        right: side,
        links: z
            .array(
                z.strictObject({
                    from: z.int().min(1).describe('A line shown on the left.'),
                    to: z.int().min(1).describe('A line shown on the right.'),
                    label: z.string().min(1).max(40),
                }),
            )
            .min(1)
            .max(3)
            .describe('In the order of the narration. A line carries one link.'),
    })
    .superRefine(
        rules(({ left, right, links }, { issue }) => {
            for (const [name, { lines }] of Object.entries({ left, right }))
                if (lines[1] - lines[0] + 1 > LINES) issue(`at most ${LINES} lines fit on one side`, name, 'lines');
            for (const [index, link] of links.entries())
                for (const [end, { lines }] of Object.entries({ from: left, to: right }) as [
                    'from' | 'to',
                    typeof left,
                ][]) {
                    const path = ['links', index, end];
                    if (link[end] < lines[0] || link[end] > lines[1])
                        issue(`outside the lines ${lines[0]} to ${lines[1]} shown there`, ...path);
                    else if (links.findIndex((other) => other[end] === link[end]) !== index)
                        issue('this line already carries a link', ...path);
                }
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ left, right }) =>
        [left, right].map(({ file, lines }) => ({ file, lines, width: PAIR.width, rows: () => lines })),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'How are these two places connected?',
    use: 'A connection between two files: a call and the function it runs, a route and its handler, a test and the code it tests. Each link joins a line on the left to a line on the right and appears with the voice.',
    avoid: 'Not for lines longer than 72 characters, because each panel takes half the stage. For one file, use `code` or `annotate`.',
    example: {
        type: 'pair',
        left: { file: 'src/orders/create.js', lines: [1, 11] },
        right: { file: 'src/payments.js', lines: [1, 7] },
        links: [
            { from: 2, to: 1, label: 'the import and what it names' },
            { from: 11, to: 3, label: 'the call and the function it runs' },
        ],
    },
};
