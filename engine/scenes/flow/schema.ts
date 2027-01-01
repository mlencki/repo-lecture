import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { boxTexts } from '../parts/graph.ts';
import { id, type Rules, rules } from '../parts/rules.ts';
import { warnOfCut } from '../parts/text.ts';

/** A box of a flow. The scenes that are a flow with something more (`explore`, `branch`) have the same boxes and arrows. */
export const box = {
    id,
    label: z.string().min(1).max(18),
    note: z.string().min(1).max(26).optional().describe('A file or a word under the label.'),
};
export const arrows = z
    .array(z.strictObject({ from: id, to: id, label: z.string().min(1).max(16).optional() }))
    .max(10);

export function joined(ids: string[], links: z.infer<typeof arrows>, { issue, unique, known }: Rules): void {
    unique(ids, ['nodes']);
    for (const [index, arrow] of links.entries()) {
        known(arrow.from, ids, 'node', 'arrows', index, 'from');
        known(arrow.to, ids, 'node', 'arrows', index, 'to');
        if (arrow.from === arrow.to) issue('an arrow leads from a node to another', 'arrows', index, 'to');
    }
}

export const shapeOf = (nodes: { value?: string }[]) =>
    nodes.some(({ value }) => value !== undefined) ? 'valued' : 'box';

export const schema = z
    .strictObject({
        type: z.literal('flow'),
        nodes: z
            .array(
                z.strictObject({
                    ...box,
                    value: mono(16).min(1).optional().describe('What it holds or returns. A new value is highlighted.'),
                }),
            )
            .min(2)
            .max(7),
        arrows,
        inside: z
            .array(z.strictObject({ name: z.string().min(1).max(22), nodes: z.array(id).min(1).max(7) }))
            .max(3)
            .optional()
            .describe('Frames: the nodes of one network, process or team.'),
        back: z.literal(true).optional().describe('The arrows point the other way: an answer, an error, a share.'),
        at: id.optional().describe('The current node. Change it, and the marker moves.'),
        shown: z
            .int()
            .min(1)
            .optional()
            .describe('How many of the nodes are visible, in the given order. Increase it to build up the diagram.'),
    })
    .superRefine(
        rules((flow, check) => {
            const { issue, known } = check;
            const ids = flow.nodes.map((node) => node.id);
            joined(ids, flow.arrows, check);
            known(flow.at, ids, 'node', 'at');
            if (flow.shown !== undefined && flow.shown > ids.length) issue(`there are ${ids.length} nodes`, 'shown');
            else if (flow.shown !== undefined && flow.at !== undefined && ids.indexOf(flow.at) >= flow.shown)
                issue(`"${flow.at}" is not drawn yet: only the first ${flow.shown} nodes are`, 'at');
            const framed = (flow.inside ?? []).flatMap((frame) => frame.nodes);
            for (const [index, { nodes }] of (flow.inside ?? []).entries())
                for (const [place, each] of nodes.entries()) {
                    known(each, ids, 'node', 'inside', index, 'nodes', place);
                    if (framed.filter((other) => other === each).length > 1)
                        issue(`"${each}" is in two frames, or twice in one`, 'inside', index, 'nodes', place);
                }
            check.readable({ ids, links: flow.arrows, shape: shapeOf(flow.nodes), frames: flow.inside });
        }),
    );

const joints = ({ nodes, arrows, inside }: z.infer<typeof schema>) =>
    JSON.stringify([
        shapeOf(nodes),
        nodes.map(({ id, label }) => [id, label]),
        arrows.map(({ from, to }) => [from, to]),
        inside,
    ]);

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: (flow, before) => joints(flow) === joints(before),
    warnings: ({ nodes }) => warnOfCut(boxTexts(nodes, shapeOf(nodes))),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What are the components, how are they grouped, and what passes between them?',
    use: 'The components a request, a job or a piece of data passes through, before showing the code of any of them. Keep the scene and move `at` as the voice goes from one to the next. `value` is what each one produces, and `back` is what returns.',
    avoid: 'For the states of one thing, use `state`. For messages over time, use `sequence`. Every node must be something the lesson can show in the target.',
    example: {
        type: 'flow',
        nodes: [
            { id: 'handler', label: 'createOrder', note: 'src/orders/create.js' },
            { id: 'carts', label: 'carts', note: 'src/carts.js' },
            { id: 'orders', label: 'orders', note: 'src/orders/store.js' },
            { id: 'payments', label: 'payments', note: 'src/payments.js' },
        ],
        arrows: [
            { from: 'handler', to: 'carts', label: 'find' },
            { from: 'handler', to: 'orders', label: 'create' },
            { from: 'handler', to: 'payments', label: 'charge' },
        ],
        at: 'handler',
    },
};
