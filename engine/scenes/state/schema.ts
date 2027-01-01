import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { boxTexts } from '../parts/graph.ts';
import { id, rules } from '../parts/rules.ts';
import { warnOfCut } from '../parts/text.ts';

export const schema = z
    .strictObject({
        type: z.literal('state'),
        states: z
            .array(z.strictObject({ id, label: z.string().min(1).max(18) }))
            .min(2)
            .max(7),
        moves: z
            .array(
                z.strictObject({
                    from: id,
                    to: id,
                    label: z.string().min(1).max(16).describe('What causes the transition.'),
                }),
            )
            .min(1)
            .max(10)
            .describe('A move may lead back, or from a state to itself.'),
        at: id.optional().describe('The state being discussed.'),
    })
    .superRefine(
        rules((machine, { issue, unique, known, readable }) => {
            const ids = machine.states.map((state) => state.id);
            unique(ids, ['states']);
            for (const [index, move] of machine.moves.entries()) {
                known(move.from, ids, 'state', 'moves', index, 'from');
                known(move.to, ids, 'state', 'moves', index, 'to');
                if (
                    move.from === move.to &&
                    machine.moves.findIndex((other) => other.from === move.from && other.to === move.to) !== index
                )
                    issue(
                        `"${move.from}" already has a move to itself; put both causes in one name`,
                        'moves',
                        index,
                        'to',
                    );
            }
            known(machine.at, ids, 'state', 'at');
            readable({ ids, links: machine.moves, shape: 'pill' });
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    warnings: ({ states }) => warnOfCut(boxTexts(states, 'pill', 'states')),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'Which states can this have, and what causes each transition?',
    use: 'Something with a status: an order, a job, a subscription. Label each transition with its cause. Keep the scene and move `at` as the voice follows it.',
    avoid: 'For the steps of a program, use `flow`, or `code` with a `path`. Do not include a state that no code of the target sets.',
    example: {
        type: 'state',
        states: [
            { id: 'cart', label: 'Cart' },
            { id: 'unpaid', label: 'Unpaid' },
            { id: 'paid', label: 'Paid' },
        ],
        moves: [
            { from: 'cart', to: 'unpaid', label: 'create' },
            { from: 'unpaid', to: 'paid', label: 'charge' },
            { from: 'unpaid', to: 'unpaid', label: 'charge fails' },
        ],
        at: 'unpaid',
    },
};
