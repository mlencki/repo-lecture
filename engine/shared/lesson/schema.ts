import { z } from 'zod';
import { file, lines } from '../../scenes/parts/excerpt.ts';
import { Scene } from '../../scenes/schemas.ts';

const sure = {
    level: z
        .enum(['read', 'ran', 'guess'])
        .describe('read: the place says it. ran: a command confirmed it. guess: inferred from names or structure.'),
    command: z.string().min(1).max(200).optional().describe('What was run, for the level ran.'),
};
const commit = z.string().regex(/^[0-9a-f]{7,40}$/, 'the hash of a commit, at least 7 characters');

/** A commit when only the history says it. */
export const Evidence = z
    .union([z.strictObject({ file, lines, ...sure }), z.strictObject({ commit, ...sure })], {
        error: 'evidence is a file with its lines, or a commit, each with its level',
    })
    .refine((evidence) => evidence.level !== 'ran' || evidence.command, {
        message: 'the level ran needs the command that was run',
        path: ['command'],
    });
export type Evidence = z.infer<typeof Evidence>;

export const Segment = z.strictObject({
    say: z
        .string()
        .trim()
        .min(30, 'too short to carry a picture: at least 30 characters')
        .max(560)
        .describe('What the voice says.'),
    show: z
        .string()
        .trim()
        .min(1)
        .max(600)
        .optional()
        .describe('The caption, when it should differ from what is said.'),
    pause: z
        .number()
        .min(0)
        .max(5)
        .optional()
        .describe('Seconds of rest after the voice; half a second when not given.'),
    scene: Scene.optional().describe('The picture. Without it the picture of the segment before stays.'),
    evidence: z
        .array(Evidence)
        .min(1)
        .max(12)
        .optional()
        .describe(
            'What in the target this segment stands on. A scene that shows lines of a file is evidence by itself.',
        ),
    general: z
        .literal(true)
        .optional()
        .describe('True for a segment that says nothing about the target: an opening, a transition, a concept.'),
});
export type Segment = z.infer<typeof Segment>;

export const Lesson = z.strictObject({
    id: z.string(),
    module: z.string().min(1).max(60),
    title: z.string().min(1).max(80),
    voice: z.string().optional(),
    segments: z.array(Segment).min(1).max(100),
});
export type Lesson = z.infer<typeof Lesson>;
