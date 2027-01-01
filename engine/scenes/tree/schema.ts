import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const ROWS = 13;
export const DEPTH = 5;
export const NAME = 28;

type Entry = { path: string; note?: string };
export type Row = { path: string; name: string; depth: number; folder: boolean; entry?: number; note?: string };

const namesOf = (path: string) => path.replace(/\/$/, '').split('/');

/** Every entry and, once each, the folders above it. An entry keeps its place among the others of its folder. */
export function rowsOf(entries: Entry[]): Row[] {
    type Node = Row & { inside: Node[] };
    const top: Node[] = [];
    for (const [index, entry] of entries.entries()) {
        const names = namesOf(entry.path);
        let level = top;
        for (const [depth, name] of names.entries()) {
            let node = level.find((each) => each.name === name);
            if (!node) {
                node = { path: names.slice(0, depth + 1).join('/'), name, depth, folder: false, inside: [] };
                level.push(node);
            }
            if (depth < names.length - 1) node.folder = true;
            else
                Object.assign(node, {
                    entry: index + 1,
                    note: entry.note,
                    folder: node.folder || entry.path.endsWith('/'),
                });
            level = node.inside;
        }
    }
    const flat = (nodes: Node[]): Row[] => nodes.flatMap(({ inside, ...row }) => [row, ...flat(inside)]);
    return flat(top);
}

export const schema = z
    .strictObject({
        type: z.literal('tree'),
        entries: z
            .array(
                z.strictObject({
                    path: z
                        .string()
                        .min(1)
                        .describe(`A file or folder in the target; no name over ${NAME} characters.`),
                    note: z.string().min(1).max(44).optional(),
                }),
            )
            .min(2)
            .max(12)
            .describe(
                `The folders above an entry are drawn by themselves: with them at most ${ROWS} rows, ${DEPTH} deep.`,
            ),
        at: z.int().min(1).optional().describe('The entry whose path is highlighted, counted from 1.'),
    })
    .superRefine(
        rules(({ entries, at }, { issue }) => {
            for (const [index, { path }] of entries.entries()) {
                const names = namesOf(path);
                const wrong = (message: string) => issue(message, 'entries', index, 'path');
                if (names.some((name) => name === '' || name === '.' || name === '..'))
                    wrong('a path from the top of the target, without "." or ".."');
                else if (names.length > DEPTH) wrong(`at most ${DEPTH} deep`);
                else if (names.some((name) => name.length > NAME))
                    wrong(`each name in a path has at most ${NAME} characters`);
                if (entries.findIndex((other) => namesOf(other.path).join('/') === names.join('/')) !== index)
                    wrong('this path is given twice');
            }
            const rows = rowsOf(entries).length;
            if (rows > ROWS)
                issue(`with the folders above them these are ${rows} rows; at most ${ROWS} fit`, 'entries');
            if (at !== undefined && at > entries.length) issue(`there are ${entries.length} entries`, 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    // Files and folders: each must be there, and none a secrets file.
    errors: ({ entries }, { refusals }) =>
        refusals(
            entries.map(({ path }) => path),
            { allowFolders: true },
        ),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Where is this file in the project?',
    use: 'Showing where a few files are among their neighbours. Include only what matters. Without `at`, the rows appear with the voice. With it, move it over segments and the highlight moves.',
    avoid: 'Do not list a whole folder. For one thing inside another, down to a function, use `zoom`.',
    example: {
        type: 'tree',
        entries: [
            { path: 'src/app.js', note: 'starts the server' },
            { path: 'src/routes.js', note: 'every address and its handler' },
            { path: 'src/orders/create.js', note: 'the handler of POST /orders' },
            { path: 'src/orders/store.js', note: 'makes the order from a cart' },
            { path: 'src/carts.js' },
            { path: 'src/payments.js' },
            { path: 'package.json' },
        ],
        at: 3,
    },
};
