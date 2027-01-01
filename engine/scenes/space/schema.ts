import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { id, rules } from '../parts/rules.ts';

const number = z.number().min(-99_999).max(99_999);
const place = z.tuple([number, number]);

export const schema = z
    .strictObject({
        type: z.literal('space'),
        title: z.string().min(1).max(70),
        width: z.number().positive().max(99_999),
        height: z.number().positive().max(99_999).describe('The ground; x goes right and y down, as on a screen.'),
        things: z
            .array(
                z.strictObject({
                    id,
                    label: z.string().min(1).max(28),
                    x: number,
                    y: number.describe('Its middle.'),
                    w: z.number().positive().max(99_999).optional(),
                    h: z.number().positive().max(99_999).optional().describe('Without a size it is a dot.'),
                    area: z.literal(true).optional().describe('A zone or a limit: only its edge.'),
                }),
            )
            .min(1)
            .max(8),
        gaps: z
            .array(z.strictObject({ from: place, to: place, label: z.string().min(1).max(24) }))
            .max(3)
            .default([])
            .describe('Distances: `19 px`.'),
    })
    .superRefine(
        rules(({ width, height, things, gaps }, { issue, unique }) => {
            unique(
                things.map((thing) => thing.id),
                ['things'],
            );
            const isOutside = (x: number, y: number) => x < 0 || y < 0 || x > width || y > height;
            const ground = `not on the ground, which is ${width} by ${height}`;
            for (const [index, { x, y, w, h }] of things.entries()) {
                if ((w === undefined) !== (h === undefined)) issue('give both w and h, or none', 'things', index);
                if (isOutside(x, y)) issue(`its middle is ${ground}`, 'things', index);
            }
            for (const [index, { from, to }] of gaps.entries())
                for (const [end, [x, y]] of Object.entries({ from, to }))
                    if (isOutside(x, y)) issue(`it is ${ground}`, 'gaps', index, end);
        }),
    );

export const hooks = {
    continues: ({ title }: z.infer<typeof schema>, before: z.infer<typeof schema>) => title === before.title,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'Where are things on a surface, and how far apart?',
    use: 'Code about positions: a layout, a collision, a drag, a map. In the next scene with the same `title`, things move.',
    avoid: 'For components without a position, use `flow`. For what a page looks like to its user, use `screen`.',
    example: {
        type: 'space',
        title: 'A mug on the shelf of the shop',
        width: 200,
        height: 80,
        things: [
            { id: 'shelf', label: 'the shelf', x: 100, y: 45, w: 160, h: 50, area: true },
            { id: 'mug', label: 'a mug', x: 60, y: 50, w: 20, h: 24 },
        ],
        gaps: [{ from: [20, 50], to: [50, 50], label: '30 cm' }],
    },
};
