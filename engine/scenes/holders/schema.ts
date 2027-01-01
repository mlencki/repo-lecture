import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { sameBut } from '../parts/before.ts';
import { mono } from '../parts/excerpt.ts';
import { id, rules } from '../parts/rules.ts';
import type { Sizes } from '../parts/sizes.ts';
import { type Placed, warnOfCut, widthOf } from '../parts/text.ts';

export const SIZES = {
    name: { size: 28, line: 38, weight: 600 },
    note: { size: 23, line: 28 },
    value: { size: 23, line: 38, weight: 500, mono: true },
    over: { size: 24, line: 38, weight: 600 },
    piece: { size: 20, line: 48, mono: true },
    sides: 28,
    between: 20,
    piecewidth: 64,
} satisfies Sizes;
/** The largest box, and what its words leave free in it. */
export const BOX = { width: 560, height: 104 };
export const ROUND = 2 * SIZES.sides + 12;

export const schema = z
    .strictObject({
        type: z.literal('holders'),
        title: z.string().min(1).max(70).optional().describe('Kept in the next scene, the arrows move.'),
        holders: z
            .array(
                z.strictObject({
                    id,
                    name: z.string().min(1).max(28),
                    note: z.string().min(1).max(36).optional(),
                    gone: z.literal(true).optional().describe('No longer needed, but still there.'),
                }),
            )
            .min(1)
            .max(5)
            .describe('Functions, variables, services.'),
        things: z
            .array(
                z.strictObject({
                    id,
                    name: z.string().min(1).max(24),
                    value: z.string().min(1).max(24).optional(),
                    cells: z
                        .array(mono(5))
                        .min(1)
                        .max(8)
                        .optional()
                        .describe('Instead of `value`: its contents, piece by piece.'),
                    gone: z.literal(true).optional().describe('It no longer exists: whoever still holds it is marked.'),
                }),
            )
            .min(1)
            .max(5)
            .describe('What they hold.'),
        holds: z
            .array(z.strictObject({ from: id, to: id }))
            .min(1)
            .max(12)
            .describe('From a holder to a thing.'),
        at: z.int().min(1).optional().describe('The holder being discussed.'),
    })
    .superRefine(
        rules(({ holders, things, holds, at }, { issue, unique, known, counted }) => {
            for (const [index, { value, cells }] of things.entries())
                if (value && cells) issue('either `value` or `cells`', 'things', index);
            const [left, right] = [holders, things].map((list) => list.map((each) => each.id));
            unique(left, ['holders']);
            unique(right, ['things']);
            for (const [index, { from, to }] of holds.entries()) {
                known(from, left, 'holder', 'holds', index, 'from');
                known(to, right, 'thing', 'holds', index, 'to');
            }
            counted(at, holders.length, 'holder', 'at');
        }),
    );

type Holders = z.infer<typeof schema>;
type Holder = Holders['holders'][number];

export function remarkOn({ id, note, gone }: Holder, { holds, things }: Holders): string {
    const isLost = holds.some(({ from, to }) => from === id && things.some((thing) => thing.id === to && thing.gone));
    const words = [gone && 'no longer needed', isLost && 'what it holds is gone', !isLost && note];
    return words.filter(Boolean).slice(0, 2).join(' · ');
}

export const [GONE, UNHELD] = ['gone', 'nobody holds it'];

/** What becomes of a thing by those that hold it, as far as they have come into the picture. */
export function stateOf(
    { id, gone }: Holders['things'][number],
    { holders, holds }: Holders,
    hasCome: (holder: Holder) => boolean,
): string {
    if (gone) return GONE;
    const by = holders.filter((holder) => holds.some(({ from, to }) => from === holder.id && to === id));
    if (!by.length) return holders.every(hasCome) ? UNHELD : '';
    if (by.every((holder) => holder.gone && hasCome(holder))) return 'kept alive';
    const come = by.filter(hasCome).length;
    return come > 1 ? `shared by ${come}` : '';
}

function textsOf(scene: Holders): Placed[] {
    const room = BOX.width - ROUND;
    return [
        ...scene.holders.flatMap((holder, index) => [
            { text: holder.name, font: SIZES.name, room, path: ['holders', index, 'name'] },
            { text: remarkOn(holder, scene), font: SIZES.note, room, path: ['holders', index, 'note'] },
        ]),
        ...scene.things.map(({ name, value }, index) => ({
            text: name,
            font: SIZES.name,
            room: value ? room - SIZES.between - widthOf(value, SIZES.value) : room,
            path: ['things', index, 'name'],
        })),
    ];
}

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: (scene, before) =>
        scene.title ? scene.title === before.title : sameBut(scene, before, 'at') !== undefined,
    warnings: (scene) => warnOfCut(textsOf(scene)),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'Who holds a reference to this, and does it still exist?',
    use: 'Something that is shared by several holders, kept alive by one, or gone while one still refers to it: references, closures, connections, foreign keys.',
    avoid: 'For what calls what, use `flow`. For how many there are, use `pileup`.',
    example: {
        type: 'holders',
        holders: [
            { id: 'cart', name: 'the cart', note: 'src/carts.js' },
            { id: 'order', name: 'the order', note: 'a copy of the list' },
        ],
        things: [
            { id: 'list', name: 'items of the cart' },
            { id: 'copy', name: 'items of the order' },
            { id: 'mug', name: 'the mug' },
        ],
        holds: [
            { from: 'cart', to: 'list' },
            { from: 'cart', to: 'mug' },
            { from: 'order', to: 'copy' },
            { from: 'order', to: 'mug' },
        ],
    },
};
