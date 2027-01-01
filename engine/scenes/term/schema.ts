import { z } from 'zod';
import { WIDTH } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const LINES = 6;

export const schema = z
    .strictObject({
        type: z.literal('term'),
        term: z.string().min(1).max(40).describe('As the target writes it.'),
        meaning: z.string().min(1).max(200).describe('In a sentence or two.'),
        file: z.string().min(1).optional().describe('A path inside the target, where the word shows. With `lines`.'),
        lines: z
            .tuple([z.int().min(1), z.int().min(1)])
            .optional()
            .describe(`The first and the last line shown: at most ${LINES}.`),
        example: z.string().min(1).max(160).optional().describe('An example in words, when no code shows it.'),
    })
    .superRefine(
        rules(({ file, lines, example }, { issue }) => {
            if (file !== undefined && lines === undefined) issue('a file needs the lines to show', 'lines');
            if (lines !== undefined && file === undefined) issue('lines need the file they are in', 'file');
            if (lines && lines[1] - lines[0] + 1 > LINES)
                issue(`at most ${LINES} lines fit under the meaning`, 'lines');
            if (file !== undefined && example !== undefined)
                issue('give the place in the code or an example in words, not both', 'example');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => (file && lines ? [{ file, lines, width: WIDTH.alone, rows: () => lines }] : []),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Teaching',
    question: 'What does this term mean here?',
    use: 'The first time a lesson needs a word with a special meaning in this target, or a technical term the viewer may not know. Explain it in your own words first, then show the code or the example.',
    avoid: 'Not for a word every developer knows. Use one scene per term.',
    example: {
        type: 'term',
        term: 'handler',
        meaning:
            'The function that the router calls for one kind of request. It is given the request and the response, and it must send an answer.',
        file: 'src/routes.js',
        lines: [6, 6],
    },
};
