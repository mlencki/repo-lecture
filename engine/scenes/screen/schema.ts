import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { id, rules } from '../parts/rules.ts';

const share = z.number().min(0).max(100);
const TOLD = 5;

export const schema = z
    .strictObject({
        type: z.literal('screen'),
        title: z.string().min(1).max(50).describe('Which page it is.'),
        items: z
            .array(
                z.strictObject({
                    id,
                    kind: z.enum(['text', 'heading', 'button', 'field', 'icon', 'picture', 'area']),
                    label: z.string().max(40).default(''),
                    x: share,
                    y: share,
                    w: share,
                    h: share.describe('Corner and size, in percent of the page.'),
                    does: z.string().min(1).max(60).optional().describe('What it does, beside the page.'),
                    file: z.string().min(1).optional(),
                    line: z.int().min(1).optional().describe('The line of the target that says so.'),
                }),
            )
            .min(2)
            .max(16)
            .describe(`Only what matters; at most ${TOLD} have \`does\`, each with its file and line.`),
        press: id.optional().describe('The item the user presses.'),
        at: z.int().min(1).optional().describe('Which of the items with `does` is being discussed.'),
    })
    .superRefine(
        rules(({ items, press, at }, { issue, unique, known, counted }) => {
            const ids = items.map((item) => item.id);
            unique(ids, ['items']);
            known(press, ids, 'item', 'press');
            const told = items.filter((item) => item.does);
            if (told.length > TOLD) issue(`at most ${TOLD} have room beside the page`, 'items');
            for (const [index, { x, y, w, h, does, file, line }] of items.entries()) {
                if (x + w > 100 || y + h > 100) issue('it goes over the edge of the page', 'items', index);
                if (does && !(file && line)) issue('what it does stands on a file and a line', 'items', index);
            }
            counted(at, told.length, 'item', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ title }, before) => title === before.title,
    errors({ items }, { linesOf }) {
        return items.flatMap(({ id, file, line }) => {
            if (!file || !line) return [];
            const lines = linesOf(file);
            if (typeof lines === 'string') return [lines];
            return line > lines.length || !lines[line - 1].trim()
                ? [`${id}: there is nothing on line ${line} of ${file}`]
                : [];
        });
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What does the user see, and which code is behind it?',
    use: 'Before the code that handles a click or fills a page. The stage labels it as a sketch.',
    avoid: 'For a screenshot from the target, use `picture`. For exact positions, use `space`.',
    example: {
        type: 'screen',
        title: 'The cart',
        items: [
            { id: 'head', kind: 'heading', label: 'Your cart', x: 5, y: 6, w: 50, h: 12 },
            { id: 'list', kind: 'area', label: '1 mug', x: 5, y: 24, w: 90, h: 40 },
            {
                id: 'order',
                kind: 'button',
                label: 'Order',
                x: 70,
                y: 74,
                w: 25,
                h: 14,
                does: 'POST /orders',
                file: 'src/routes.js',
                line: 6,
            },
        ],
        press: 'order',
    },
};
