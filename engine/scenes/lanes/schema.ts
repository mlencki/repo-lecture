import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';
import type { Sizes } from '../parts/sizes.ts';
import { type Placed, refuseLong, warnOfWide } from '../parts/text.ts';

export const NAMES = 280;
const SPAN = 1470;
export const LABEL = 330;

type Lanes = {
    lanes: { name: string; spans: { from: number; to: number; label?: string }[] }[];
    marks: { time: number; label: string }[];
};

const [ROUND, BESIDE] = [24, 12];

export const SIZES = {
    lane: { size: 27, line: 40, weight: 600 },
    span: { size: 21, line: 60 },
    mark: { size: 23, line: 40 },
    end: { size: 24, line: 32, mono: true },
    height: 108,
} satisfies Sizes;

/** The labels, and the room each has when the time is drawn this long. */
export const labelsOf = ({ lanes, marks }: Lanes, long = SPAN): Placed[] => [
    ...lanes.flatMap(({ spans }, lane) =>
        spans.map(({ from, to, label = '' }, index) => ({
            text: label,
            font: SIZES.span,
            room: ((to - from) / endOf(lanes)) * long - ROUND,
            path: ['lanes', lane, 'spans', index, 'label'],
        })),
    ),
    ...marks.map(({ label }, index) => ({
        text: label,
        font: SIZES.mark,
        room: LABEL - BESIDE,
        path: ['marks', index, 'label'],
    })),
];

const textsOf = (scene: Lanes): Placed[] => [
    ...scene.lanes.map(({ name }, lane) => ({
        text: name,
        font: SIZES.lane,
        room: NAMES - BESIDE,
        path: ['lanes', lane, 'name'],
    })),
    ...labelsOf(scene),
];

export const schema = z
    .strictObject({
        type: z.literal('lanes'),
        unit: z.string().min(1).max(8).optional().describe('ms, s.'),
        lanes: z
            .array(
                z.strictObject({
                    name: z.string().min(1).max(18).describe('A thread, a worker, a request.'),
                    spans: z
                        .array(
                            z.strictObject({
                                from: z.number().min(0),
                                to: z.number().min(0),
                                label: z
                                    .string()
                                    .min(1)
                                    .max(40)
                                    .optional()
                                    .describe('It must fit in the length of its span.'),
                                waits: z.literal(true).optional().describe('Drawn empty.'),
                            }),
                        )
                        .min(1)
                        .max(8),
                }),
            )
            .min(2)
            .max(5),
        marks: z
            .array(z.strictObject({ time: z.number().min(0), label: z.string().min(1).max(24) }))
            .max(3)
            .default([])
            .describe('Moments that concern all lanes.'),
        at: z
            .number()
            .min(0)
            .optional()
            .describe(
                'The time we are at. Without it the time runs through with the voice, and stays at the end in a next segment that keeps the picture.',
            ),
    })
    .superRefine(
        rules((scene, check) => {
            const { lanes, marks, at } = scene;
            const { issue } = check;
            const end = endOf(lanes);
            const inTime = (time: number | undefined, ...path: (string | number)[]) => {
                if (time !== undefined && time > end) issue('it is after the end of every lane', ...path);
            };
            for (const [lane, { spans }] of lanes.entries())
                for (const [index, { from, to }] of spans.entries()) {
                    const path = ['lanes', lane, 'spans', index];
                    if (to <= from) issue('it ends before it begins', ...path);
                    else if (index > 0 && from < spans[index - 1].to)
                        issue('it begins before the span before it ends: what overlaps goes on another lane', ...path);
                }
            for (const [index, { time }] of marks.entries()) {
                inTime(time, 'marks', index, 'time');
                if (index > 0 && ((time - marks[index - 1].time) / end) * SPAN < LABEL)
                    issue('too close to the mark before it, or not in order of time', 'marks', index, 'time');
            }
            inTime(at, 'at');
            refuseLong(() => textsOf(scene), check);
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = { warnings: (scene) => warnOfWide(() => textsOf(scene)) };

export const endOf = (lanes: { spans: { to: number }[] }[]): number =>
    Math.max(...lanes.flatMap(({ spans }) => spans.map(({ to }) => to)));

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What happens in parallel, and who waits for whom?',
    use: 'Work that overlaps or waits: threads, parallel requests, async calls, a lock, a race condition. The lengths are to scale.',
    avoid: 'For events one after another, use `timeline`. For who sends what, use `sequence`. If the numbers are not measured, leave out `unit` and say so in the narration.',
    example: {
        type: 'lanes',
        lanes: [
            {
                name: 'createOrder',
                spans: [
                    { from: 0, to: 3, label: 'waits for the cart', waits: true },
                    { from: 3, to: 5, label: 'checks it' },
                    { from: 5, to: 8, label: 'waits for the store', waits: true },
                    { from: 8, to: 11, label: 'waits for the charge', waits: true },
                    { from: 11, to: 12 },
                ],
            },
            { name: 'carts', spans: [{ from: 0, to: 3, label: 'find' }] },
            { name: 'orders', spans: [{ from: 5, to: 8, label: 'create' }] },
            { name: 'payments', spans: [{ from: 8, to: 11, label: 'charge' }] },
        ],
        marks: [{ time: 11, label: 'the order is paid' }],
    },
};
