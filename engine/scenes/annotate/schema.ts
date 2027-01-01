import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('annotate'),
        file,
        lines: lines.describe('The first and the last highlighted line, counted from 1.'),
        notes: z
            .array(
                z.strictObject({
                    line: z.int().min(1).describe('A highlighted line, counted from 1.'),
                    text: z.string().min(1).max(90),
                }),
            )
            .min(1)
            .max(4)
            .describe('In the order of the narration, from the top of the file down, with one note per line.'),
    })
    .superRefine(
        rules(({ lines: [first, last], notes }, { issue }) => {
            for (const [index, note] of notes.entries()) {
                const above = notes[index - 1]?.line;
                if (note.line < first || note.line > last)
                    issue(`outside the lit lines ${first} to ${last}`, 'notes', index, 'line');
                else if (above !== undefined && note.line <= above)
                    issue(
                        `notes go down the file, one to a line; this one follows the note on line ${above}`,
                        'notes',
                        index,
                        'line',
                    );
            }
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: ({ file, lines }) => [windowed(file, lines, WIDTH.withPath)],
    // Code of the same file stays, and the light travels in it.
    continues: ({ file }, before) => file === before.file,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'What should I notice in these lines?',
    use: 'An excerpt where individual lines deserve a comment: a guard, an order that matters, a pitfall, a setting in a configuration file. The voice goes through the notes in order, and each note appears when its turn comes.',
    avoid: 'Do not highlight more than 15 lines at once: split the excerpt. Do not repeat what a line plainly says. To walk through steps, use `code` with a `path`, which shows the current position.',
    example: {
        type: 'annotate',
        file: 'src/orders/create.js',
        lines: [5, 11],
        notes: [
            { line: 7, text: 'An empty cart stops here, before anything is created.' },
            { line: 11, text: 'Charged last: by now the order exists.' },
        ],
    },
};
