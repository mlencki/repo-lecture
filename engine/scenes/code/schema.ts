import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { sameBut } from '../parts/before.ts';
import { file, lines } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';
import { WIDTH, windowed } from './layout.ts';

export const schema = z
    .strictObject({
        type: z.literal('code'),
        file,
        lines: lines.describe('The first and the last highlighted line, counted from 1.'),
        path: z
            .strictObject({
                title: z.string().min(1).max(30),
                steps: z
                    .array(z.strictObject({ label: z.string().min(1).max(26), note: z.string().max(38).optional() }))
                    .min(2)
                    .max(6),
                at: z.int().min(1).describe('The current step, counted from 1.'),
            })
            .optional(),
    })
    .superRefine(
        rules(({ path }, { issue }) => {
            if (path && path.at > path.steps.length) issue(`the path has ${path.steps.length} steps`, 'path', 'at');
        }),
    );

export const widthOf = ({ path }: { path?: unknown }): number => (path ? WIDTH.withPath : WIDTH.alone);

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: (scene) => [windowed(scene.file, scene.lines, widthOf(scene))],
    continues: (scene, before) => scene.file === before.file || sameBut(scene.path, before.path, 'at') !== undefined,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'Which lines do this, and where are we in the process?',
    use: 'Whenever the voice talks about specific lines. Repeat the same `path` in consecutive segments and change `at`: the highlight and the marker move.',
    avoid: 'Do not highlight more than 15 lines at once: split the excerpt over several segments. For notes on individual lines, use `annotate`.',
    example: {
        type: 'code',
        file: 'src/orders/create.js',
        lines: [7, 9],
        path: {
            title: 'Where the request is',
            steps: [
                { label: 'Find the cart', note: 'carts.find' },
                { label: 'Is it empty?', note: 'answer 422 and stop' },
                { label: 'Create the order', note: 'orders.create' },
            ],
            at: 2,
        },
    },
};
