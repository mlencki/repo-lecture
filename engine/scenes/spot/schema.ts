import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('spot'),
        file,
        lines: lines.describe(
            'The first and the last line of the excerpt, counted from 1: any of them can be pressed.',
        ),
        question: z.string().min(1).max(90),
        answer: lines.describe(
            'The first and the last right line (the same number twice for one line; three at most). Pressing any of them is right.',
        ),
        why: z.string().min(1).max(120).optional().describe('One sentence on why; shown with the answer.'),
    })
    .superRefine(
        rules(({ lines: [first, last], answer: [from, to] }, { issue }) => {
            const wrong = (message: string) => issue(message, 'answer');
            if (from < first || to > last || to < from)
                wrong(`the right lines are not inside the excerpt, lines ${first} to ${last}`);
            else if (to - from > 2) wrong('at most three lines are right: ask about less');
            else if (last - first - (to - from) < 2)
                wrong('the excerpt needs at least two lines that are not right, or there is nothing to find');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [windowed(file, lines, WIDTH.withPath)],
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'Which line does it?',
    use: 'Making the viewer look for one thing in an excerpt: the guard, the write, the call that leaves the file. They click a line. Say only the question. The next segment (no scene) names the line.',
    avoid: 'Not if the answer is spread over the excerpt, or if the excerpt has more than 15 lines. For the result of a line, use `predict`.',
    example: {
        type: 'spot',
        file: 'src/orders/create.js',
        lines: [5, 13],
        question: 'Which line stops an empty cart?',
        answer: [7, 8],
        why: 'The check on line 7 answers with an error before any order is made.',
    },
};
