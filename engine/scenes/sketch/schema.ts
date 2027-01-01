import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { said } from '../parts/cues.ts';
import { id, type Rules, rules } from '../parts/rules.ts';
import { inside, type Kind, labelOf, MOST, POINTS, reach, SHEET, type Shape } from './drawing.ts';

// What a letter was taken to be wide, in units of the sheet, before they were measured: a label that passed then is
// warned about and not refused.
const LETTER = 1.25;

function shapeRules(shape: Shape, index: number, { issue }: Rules): void {
    const { kind, points, label } = shape;
    const [least, most] = POINTS[kind];
    const count = least === most ? least : `${least} to ${most}`;
    if (points.length < least || points.length > most) {
        issue(`a ${kind} has ${count} points`, 'shapes', index, 'points');
        return;
    }
    if (kind === 'text' && !label) issue('a text needs its `label`', 'shapes', index, 'label');
    const isOver = reach(shape).some(
        ([x, y]) => x < -0.01 || y < -0.01 || x > SHEET.width + 0.01 || y > SHEET.height + 0.01,
    );
    if (isOver)
        issue(`it goes over the edge of the sheet: ${SHEET.width} by ${SHEET.height}`, 'shapes', index, 'points');
}

/** What is wrong with where the labels lie, when each is as wide as it is drawn, or at most so wide. */
function labelProblems(shapes: (Shape & { id: string })[], most?: number[]): { message: string; index: number }[] {
    const labels = shapes.map((shape, index) => (shape.label ? labelOf(shape, most?.[index]) : undefined));
    return labels.flatMap((box, index) => {
        if (!box) return [];
        const said: string[] = [];
        if (box.w > inside(shapes[index])) said.push('its label is wider than it: write it beside, as a `text`');
        else if (
            box.x - box.w / 2 < 0 ||
            box.x + box.w / 2 > SHEET.width ||
            box.y - box.h / 2 < 0 ||
            box.y + box.h / 2 > SHEET.height
        )
            said.push('its label goes over the edge of the sheet');
        const under = labels.findIndex(
            (other, place) =>
                other &&
                place < index &&
                Math.abs(other.x - box.x) < (other.w + box.w) / 2 &&
                Math.abs(other.y - box.y) < (other.h + box.h) / 2,
        );
        if (under >= 0) said.push(`its label lies on the label of "${shapes[under].id}"`);
        return said.map((message) => ({ message, index }));
    });
}

export const schema = z
    .strictObject({
        type: z.literal('sketch'),
        title: z.string().min(1).max(70),
        why: z
            .string()
            .min(30)
            .max(240)
            .describe('Not shown on the stage: the scenes you considered, and what each one cannot show.'),
        shapes: z
            .array(
                z.strictObject({
                    id,
                    kind: z.enum(Object.keys(POINTS) as [Kind, ...Kind[]]),
                    points: z
                        .array(z.tuple([z.number(), z.number()]))
                        .min(1)
                        .max(MOST)
                        .describe(
                            'x to 160, y down to 60. Box: two corners. Circle: middle, edge. Arc: middle, start, end, clockwise. Curve: smooth through all; closed when it ends where it began.',
                        ),
                    label: z.string().min(1).max(40).optional(),
                    look: z.enum(['filled', 'solid', 'dashed', 'thick', 'faint']).optional(),
                    about: z
                        .tuple([z.number(), z.number()])
                        .optional()
                        .describe('It rotates around this point to its new position.'),
                    lit: z.literal(true).optional(),
                    said,
                }),
            )
            .min(1)
            .max(24)
            .describe('Later ones lie on top. One without `said` comes with the one before it.'),
    })
    .superRefine(
        rules(({ shapes }, check) => {
            const { issue, unique } = check;
            unique(
                shapes.map((shape) => shape.id),
                ['shapes'],
            );
            for (const [index, shape] of shapes.entries()) shapeRules(shape, index, check);
            const whole = shapes.every(({ kind, points }) => points.length >= POINTS[kind][0]);
            if (!whole) return;
            const most = shapes.map((shape) => Math.min(labelOf(shape).w, (shape.label?.length ?? 0) * LETTER));
            for (const { message, index } of labelProblems(shapes, most)) issue(message, 'shapes', index, 'label');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    listed: ({ shapes }) => shapes.filter((shape) => shape.said),
    // The same drawing: a shape that has other points now moves there.
    continues: ({ title }, before) => title === before.title,
    warnings: ({ shapes }) => labelProblems(shapes).map(({ message, index }) => `shapes.${index}.label: ${message}`),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Teaching',
    question: 'What if no other scene fits?',
    use: 'The last resort, for an idea with its own shape: an angle, a form, a detour. At most two per lesson. In the next scene with the same `title`, shapes move.',
    avoid: 'Not for anything another scene can show, even if less well: the tool cannot check a drawing, and the stage says so.',
    example: {
        type: 'sketch',
        title: 'How far the lid of the box opens',
        why: 'space shows places and sizes but no angle; morph shows two states but not the turn between them.',
        shapes: [
            {
                id: 'box',
                kind: 'box',
                points: [
                    [50, 40],
                    [110, 56],
                ],
                label: 'the box of a mug',
                look: 'filled',
            },
            {
                id: 'lid',
                kind: 'line',
                points: [
                    [50, 40],
                    [92, 10],
                ],
                lit: true,
                said: 'The lid',
            },
            {
                id: 'closed',
                kind: 'line',
                points: [
                    [50, 40],
                    [102, 40],
                ],
                look: 'dashed',
            },
            {
                id: 'angle',
                kind: 'arc',
                points: [
                    [50, 40],
                    [66, 28.6],
                    [70, 40],
                ],
                label: '35 degrees',
                said: 'the angle',
            },
        ],
    },
};
