import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { ROOM } from '../parts/room.ts';
import { id, rules } from '../parts/rules.ts';
import { columns } from '../parts/text.ts';

type Node = { id: string; label: string; note?: string; under?: string };

/** A letter of a label at its full size, and what a box has beside its letters. */
const [LETTER, SMALL, SIDES, GAP] = [15.6, 11, 36, 18];
const [HEAD, FOOT] = [60, 64];
const LINK = { least: 44, most: 96 };
/** Below this share of its size a label cannot be read from a seat. */
const LEAST = 0.7;
const DEEPEST = 5;

function way(nodes: Node[], from: Node): Node[] | undefined {
    const out = [from];
    for (
        let node = nodes.find((each) => each.id === from.under);
        node;
        node = nodes.find((each) => each.id === node?.under)
    ) {
        if (out.includes(node)) return undefined;
        out.push(node);
    }
    return out;
}

/** Where every node stands: those with nothing under them side by side, each other over the middle of its own. */
export function arrangement(nodes: Node[]) {
    const places: Record<string, { x: number; level: number }> = {};
    let ends = 0;
    const put = (node: Node, level: number): number => {
        const own = nodes.filter((each) => each.under === node.id).map((each) => put(each, level + 1));
        const x = own.length ? (own[0] + own[own.length - 1]) / 2 : ends++ + 0.5;
        places[node.id] = { x, level };
        return x;
    };
    for (const node of nodes) if (node.under === undefined) put(node, 0);
    const levels = 1 + Math.max(0, ...Object.values(places).map(({ level }) => level));
    const widest =
        Math.max(...nodes.map(({ label, note }) => Math.max(columns(label) * LETTER, columns(note ?? '') * SMALL))) +
        SIDES;
    const tall = nodes.some(({ note }) => note) ? 82 : 58;
    const room = ROOM.height - HEAD - FOOT;
    // As large as the height allows with a line of some length between two levels, and no wider than the stage.
    const most = Math.min(1.9, (room - LINK.least * (levels - 1)) / levels / tall);
    const scale = Math.min(most, (ROOM.width / Math.max(1, ends) - GAP) / widest);
    const slot = Math.min(ROOM.width / Math.max(1, ends), widest * scale * 1.2 + 50);
    const box = { width: widest * scale, height: tall * scale };
    const step = Math.min(box.height + LINK.most, (room - box.height) / Math.max(1, levels - 1));
    const high = HEAD + (levels - 1) * step + box.height + FOOT;
    const [left, top] = [(ROOM.width - ends * slot) / 2, (ROOM.height - high) / 2];
    return {
        scale,
        box,
        top,
        foot: top + high - FOOT + 18,
        places: Object.fromEntries(
            Object.entries(places).map(([name, { x, level }]) => [
                name,
                { x: left + x * slot, y: top + HEAD + level * step, level },
            ]),
        ),
    };
}

export const schema = z
    .strictObject({
        type: z.literal('hierarchy'),
        title: z.string().min(1).max(70),
        nodes: z
            .array(
                z.strictObject({
                    id,
                    label: mono(16).min(1),
                    note: mono(20).min(1).optional(),
                    under: id.optional().describe('Its parent node. A node without one is a root.'),
                    by: z.string().min(1).max(8).optional().describe('The label on the line to it: `yes`.'),
                }),
            )
            .min(2)
            .max(20)
            .describe(`From left to right, at most ${DEEPEST} levels.`),
        lit: z.array(id).max(20).default([]).describe('Highlighted one after another: a path down, a subtree.'),
        note: z.string().min(1).max(110).optional().describe('What was just done.'),
    })
    .superRefine(
        rules(({ nodes, lit }, { issue, unique, known, hasIssues }) => {
            const ids = nodes.map((node) => node.id);
            unique(ids, ['nodes']);
            for (const [index, { under, by }] of nodes.entries()) {
                known(under, ids, 'node', 'nodes', index, 'under');
                if (by && !under) issue('there is no line to a top', 'nodes', index, 'by');
            }
            for (const [index, each] of lit.entries()) known(each, ids, 'node', 'lit', index);
            if (hasIssues()) return;
            const ways = nodes.map((node) => way(nodes, node));
            const round = ways.indexOf(undefined);
            if (round >= 0) return issue('it stands under itself', 'nodes', round, 'under');
            if (ways.some((each) => each && each.length > DEEPEST))
                return issue(`more than ${DEEPEST} levels`, 'nodes');
            if (arrangement(nodes).scale < LEAST)
                issue('too wide to read on the stage: fewer nodes side by side, or shorter labels', 'nodes');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ title }, before) => title === before.title,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What is the structure of this tree, and how does it grow or split?',
    use: 'Any tree: parsed text, an index, elements, categories, decisions. In the next scene with the same `title`, nodes appear, disappear and move.',
    avoid: 'For files, use `tree`. For branches that join again, use `flow`.',
    example: {
        type: 'hierarchy',
        title: 'What the shop sells',
        nodes: [
            { id: 'all', label: 'everything' },
            { id: 'kitchen', label: 'kitchen', under: 'all' },
            { id: 'mugs', label: 'mugs', note: '12 of them', under: 'kitchen' },
            { id: 'plates', label: 'plates', note: '8 of them', under: 'kitchen' },
            { id: 'paper', label: 'paper', under: 'all' },
        ],
        lit: ['all', 'kitchen', 'mugs'],
        note: 'A mug is found from the top, one choice at a time.',
    },
};
