import { z } from 'zod';

const answer = z.enum(['yes', 'no', 'cannot tell']);

export const SegmentVerdict = z.object({ n: z.int(), say_true: answer, picture_true: answer, cited: answer });

export const Fault = z.object({
    n: z.int(),
    place: z.enum(['say', 'picture', 'evidence']),
    quote: z.string(),
    wrong: z.string(),
    file: z.string(),
    lines: z.array(z.int()).min(1).max(2),
    severity: z.enum(['high', 'medium', 'low']),
    correction: z.string(),
});
export type Fault = z.infer<typeof Fault>;

export const ReviewerAnswer = z.object({ segments: z.array(SegmentVerdict), faults: z.array(Fault) });
export type ReviewerAnswer = z.infer<typeof ReviewerAnswer>;
