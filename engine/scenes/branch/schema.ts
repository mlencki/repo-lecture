import { z } from 'zod';
import { WIDTH } from '../code/layout.ts';
import { arrows, box, joined } from '../flow/schema.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { boxTexts } from '../parts/graph.ts';
import { id, type Rules, rules } from '../parts/rules.ts';
import { warnOfCut } from '../parts/text.ts';

export const ROOM = { width: WIDTH.withPath, height: 716 };

type Branch = {
    nodes: { id: string; label: string }[];
    arrows: { from: string; to: string }[];
    cases: { path: string[] }[];
};

/** The way of a case begins where all begin, and an arrow leads from each of its nodes to the next. */
function followed({ nodes, arrows, cases }: Branch, index: number, { issue, known }: Rules): void {
    const { path } = cases[index];
    const at = ['cases', index, 'path'];
    const ids = nodes.map((node) => node.id);
    for (const [place, node] of path.entries()) {
        known(node, ids, 'node', ...at, place);
        const next = path[place + 1];
        if (next !== undefined && !arrows.some((arrow) => arrow.from === node && arrow.to === next))
            issue(`no arrow leads from "${node}" to "${next}"`, ...at, place + 1);
    }
    const [start] = cases[0].path;
    if (path[0] !== start) issue(`every case starts at the same node, "${start}"`, ...at, 0);
}

/** No case before it ends where this one does, or at a node of the same name: the viewer chooses between those names. */
function endsAlone({ nodes, cases }: Branch, index: number, { issue }: Rules): void {
    const { path } = cases[index];
    const end = ['cases', index, 'path', path.length - 1];
    const nameOf = (id?: string) => nodes.find((node) => node.id === id)?.label;
    const [last, name] = [path.at(-1), nameOf(path.at(-1))];
    const others = cases.slice(0, index).map((other) => other.path.at(-1));
    if (others.includes(last)) issue(`"${last}" is where another case ends too`, ...end);
    else if (name !== undefined && others.some((other) => nameOf(other) === name))
        issue(`another case ends at a node called "${name}" too`, ...end);
}

export const schema = z
    .strictObject({
        type: z.literal('branch'),
        nodes: z.array(z.strictObject(box)).min(3).max(7),
        arrows,
        cases: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(28).describe('In a few words: "The cart is empty".'),
                    path: z
                        .array(id)
                        .min(2)
                        .max(7)
                        .describe(
                            'Its nodes from the first, which all cases share, to the last, where no other case ends; an arrow joins each to the next.',
                        ),
                }),
            )
            .min(2)
            .max(3),
        asks: z.int().min(1).describe('The case asked about, counted from 1.'),
        why: z.string().min(1).max(110).optional().describe('One sentence on why; shown with the answer.'),
    })
    .superRefine(
        rules((branch, check) => {
            const { issue, unique } = check;
            const ids = branch.nodes.map((node) => node.id);
            joined(ids, branch.arrows, check);
            if (branch.asks > branch.cases.length) issue(`there are ${branch.cases.length} cases`, 'asks');
            for (const index of branch.cases.keys()) {
                followed(branch, index, check);
                endsAlone(branch, index, check);
            }
            unique(
                branch.cases.map(({ name }) => name),
                ['cases'],
                'name',
            );
            check.readable({ ids, links: branch.arrows, shape: 'box', room: ROOM });
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = { warnings: ({ nodes }) => warnOfCut(boxTexts(nodes, 'box')) };

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    question: 'What if…?',
    use: 'After a flow with a condition: two or three named cases and the path of each. The viewer selects the node where the given case ends, and the answer highlights the path. Name only the case. The next segment (no scene) says where it ends.',
    avoid: 'Not for cases that end at the same node. For the result of one input, use `predict`.',
    example: {
        type: 'branch',
        nodes: [
            { id: 'find', label: 'carts.find', note: 'src/carts.js' },
            { id: 'check', label: 'Is the cart empty?', note: 'create.js, line 7' },
            { id: 'refuse', label: 'Answer 422', note: 'Cart is empty' },
            { id: 'create', label: 'orders.create', note: 'src/orders/store.js' },
            { id: 'charge', label: 'payments.charge', note: 'src/payments.js' },
            { id: 'done', label: 'Answer 201', note: 'the order' },
        ],
        arrows: [
            { from: 'find', to: 'check' },
            { from: 'check', to: 'refuse', label: 'yes' },
            { from: 'check', to: 'create', label: 'no' },
            { from: 'create', to: 'charge' },
            { from: 'charge', to: 'done' },
        ],
        cases: [
            { name: 'The cart is empty', path: ['find', 'check', 'refuse'] },
            { name: 'The cart has items', path: ['find', 'check', 'create', 'charge', 'done'] },
        ],
        asks: 1,
        why: 'The check on line 7 answers before any order is made.',
    },
};
