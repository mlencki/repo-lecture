import { z } from 'zod';
import { LESSON_ID, MODULE_ID, NOTE_ID } from './words.ts';

export const REQUEST_STATES = ['waiting', 'working', 'asking', 'done', 'failed'] as const;
export type RequestState = (typeof REQUEST_STATES)[number];

const lesson = z.string().regex(LESSON_ID);
const comment = z.string().trim().min(1).max(4000).optional().describe('The words of the viewer.');

export const RequestInput = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('refresh-map'), module: z.string().regex(MODULE_ID).optional(), comment }),
    z.strictObject({ kind: z.literal('revise-programme'), comment }),
    z.strictObject({ kind: z.literal('profile-changed') }),
    z.strictObject({ kind: z.literal('write-lesson'), lesson, comment }),
    z.strictObject({ kind: z.literal('answer-note'), note: z.string().regex(NOTE_ID), lesson: lesson.optional() }),
    z.strictObject({ kind: z.literal('update-tool') }),
]);
export type RequestInput = z.infer<typeof RequestInput>;
export type RequestKind = RequestInput['kind'];

/** Asked for by earlier versions: `splitBulkRequests` takes them apart. */
export const RETIRED_KINDS = ['write-module', 'write-all'] as const;

export const Request = z.object({
    id: z.string(),
    kind: z.enum([...RequestInput.options.map((option) => option.shape.kind.value), ...RETIRED_KINDS]),
    module: z.string().optional(),
    lesson: z.string().optional(),
    note: z.string().optional(),
    comment: z.string().optional(),
    created: z.string(),
    rest: z.literal(true).optional().describe('One of the lessons asked for all at once: it lets the others go first.'),
    attempt: z.number().int().optional().describe('How many times it was taken.'),
    begun: z.string().optional().describe('When it was taken for the first time.'),
    started: z.string().optional().describe('When it was taken last.'),
    ended: z.string().optional().describe('When it was closed.'),
    doing: z.string().max(200).optional().describe('What the agent last said it is doing; only while it is worked on.'),
    question: z.string().optional().describe('What the agent has to know from the viewer to go on.'),
    answer: z.string().optional().describe('What the viewer said to that.'),
    reason: z.string().optional().describe('Why it failed.'),
});
export type Request = z.infer<typeof Request>;

export type QueuedRequest = Request & {
    state: RequestState;
    /** Minutes since the last sign of life of its agent, while it is worked on. */
    quiet?: number;
};

export const OPEN_STATES: RequestState[] = ['waiting', 'working', 'asking'];

export const isOpen = ({ state }: { state: RequestState }) => OPEN_STATES.includes(state);
