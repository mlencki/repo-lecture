import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('fill'),
        file,
        lines: lines.describe('The first and the last highlighted line, counted from 1.'),
        line: z.int().min(1).describe('The highlighted line with the gap.'),
        options: z
            .array(
                z
                    .string()
                    // A tab would be drawn wider than the one character the gap keeps for it.
                    .regex(/^(?!.*\t)\S(.*\S)?$/, 'a piece of code on one line, with no space at either end')
                    .max(30),
            )
            .min(2)
            .max(4)
            .describe('Pieces of code to choose from.'),
        answer: z
            .int()
            .min(1)
            .describe(
                'The right option, counted from 1: the text left out. It must stand in that line of the file, once.',
            ),
        why: z.string().min(1).max(110).optional().describe('One sentence on why; shown with the answer.'),
    })
    .superRefine(
        rules(({ lines: [first, last], line, options, answer }, { issue }) => {
            if (line < first || line > last) issue(`outside the lit lines ${first} to ${last}`, 'line');
            if (answer > options.length) issue('the answer is not one of the options', 'answer');
            if (new Set(options).size < options.length) issue('two options are the same', 'options');
        }),
    );

/** The text of the right option: what is left out of the line. */
export const pieceOf = ({ options, answer }: { options: string[]; answer: number }): string => options[answer - 1];

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [windowed(file, lines, WIDTH.withPath)],
    // The gap is found in its line by the text of the right option: it must be there, once.
    errors(scene, { linesOf }) {
        const lines = linesOf(scene.file);
        const line = typeof lines === 'string' ? undefined : lines[scene.line - 1];
        // What is wrong with the file or with its lines is said of the excerpt.
        if (line === undefined) return [];
        const piece = pieceOf(scene);
        const times = line.split(piece).length - 1;
        const where = `line ${scene.line} of ${scene.file}`;
        if (times === 0) return [`the right option "${piece}" is not in ${where}`];
        return times > 1 ? [`the right option "${piece}" is ${times} times in ${where}: take a longer piece`] : [];
    },
    // The frame over the gap is as wide as the right option.
    warnings(scene) {
        const { length } = pieceOf(scene);
        const told = scene.options.filter((option) => Math.abs(option.length - length) > 5);
        if (!told.length) return [];
        const others = told.map((option) => `"${option}"`).join(', ');
        return [
            `the gap is as wide as the right option, ${length} characters, which gives away that ${others} are not it: choose options of about one length`,
        ];
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'What belongs in the gap?',
    use: 'Making the viewer recall one piece of an excerpt they have seen: the call, the condition, the status. It stays blank until the viewer answers. Say only what is missing. The next segment (no scene) gives the answer.',
    avoid: 'Not for a piece one can only guess, such as a name. The other options must be wrong in this code and about the same length.',
    example: {
        type: 'fill',
        file: 'src/orders/create.js',
        lines: [5, 13],
        line: 11,
        options: ['orders.create', 'payments.charge', 'carts.find'],
        answer: 2,
        why: 'The order exists by now; what is left is to take the money.',
    },
};
