import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { said } from '../parts/cues.ts';
import { place, within } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('heatmap'),
        folder: place.optional().describe('Only this folder; all of the target without it.'),
        marks: z
            .array(
                z.strictObject({ path: place.describe('A file or a folder.'), label: z.string().min(1).max(40), said }),
            )
            .max(5)
            .default([])
            .describe('What to look at.'),
        at: z.int().min(1).optional().describe('The mark being discussed, counted from 1.'),
    })
    .superRefine(
        rules(({ folder, marks, at }, { issue, counted }) => {
            for (const [index, { path }] of marks.entries())
                if (folder && !within(path, folder)) issue(`it is not in ${folder}`, 'marks', index, 'path');
            counted(at, marks.length, 'mark', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    listed: ({ marks }) => marks,
    measured: () => true,
    errors: ({ folder, marks }, { refusals }) =>
        refusals([...(folder ? [folder] : []), ...marks.map(({ path }) => path)], { allowFolders: true }),
    warnings({ folder = '', marks }, { codeIn }) {
        const code = codeIn(folder);
        if (!code.length) return [`the heat map is empty: ${folder || 'the target'} is not a folder with code in it`];
        return marks
            .filter(({ path }) => !code.some((file) => within(file, path)))
            .map(({ path }) => `the heat map has no tile for ${path}: it holds only code, not data or documents`);
    },
    film({ folder = '' }, { maps }, { mapOf }) {
        maps[folder] ??= mapOf(folder);
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Where is the code, and where does it change?',
    use: 'A large target. The tool measures it: a larger tile has more code, and a stronger colour means more commits.',
    avoid: 'For a few files, use `tree`. For dependencies between components, use `flow` or `layers`.',
    example: {
        type: 'heatmap',
        marks: [
            { path: 'src/orders', label: 'where an order is made' },
            { path: 'src/payments.js', label: 'the only part that takes money' },
        ],
    },
};
