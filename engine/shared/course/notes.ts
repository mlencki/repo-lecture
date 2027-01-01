import { z } from 'zod';
import { LESSON_ID } from './words.ts';

/** The tool adds what was said and shown at that moment. */
export const NoteInput = z.strictObject({
    lesson: z.string().regex(LESSON_ID),
    time: z.number().min(0).describe('Seconds into the lesson.'),
    version: z.int().positive().optional().describe('The version of the lesson that was watched.'),
    text: z.string().trim().min(1).max(2000),
    kind: z.enum(['note', 'question']),
});
export type NoteInput = z.infer<typeof NoteInput>;

export const Note = NoteInput.extend({
    id: z.string(),
    created: z.string(),
    said: z.string().describe('What was being said at that moment.'),
    scene: z.string().describe('The kind of scene on the stage, and the file it showed.'),
    answer: z.string().trim().min(1).max(4000).optional(),
});
export type Note = z.infer<typeof Note>;
