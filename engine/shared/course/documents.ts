import { z } from 'zod';
import { KINDS } from '../../scenes/schemas.ts';
import { DEPTHS, LESSON_ID, LONGEST_PROFILE, MODULE_ID, RATINGS } from './words.ts';

const concepts = z.array(z.string().trim().min(1).max(80)).max(60);
const id = z.string().regex(MODULE_ID, 'small letters, digits and hyphens');
const text = (most: number) => z.string().trim().min(1).max(most);

export const Source = z.strictObject({
    file: z.string().min(1),
    lines: z.tuple([z.int().min(1), z.int().min(1)]).optional(),
});
export type Source = z.infer<typeof Source>;

export const CourseFile = z.strictObject({
    name: text(60),
    evidence: z
        .enum(['require', 'advise'])
        .optional()
        .describe('advise: a statement without evidence is a warning, not an error.'),
    without: z
        .array(z.enum(Object.keys(KINDS) as [string, ...string[]]))
        .optional()
        .describe('The kinds of scene the viewer turned off: no lesson of this course may use them.'),
    spoken: z
        .record(z.string().min(1).max(40), text(80))
        .optional()
        .describe(
            'How the voice says a name of this target it reads wrongly: the written form, then the spoken one, as in { "Conduit": "con-do-it" }.',
        ),
});

/** In the viewer's own words: what they know and want, what lessons must never show, how to speak. */
export const Profile = z.strictObject({ about: z.string().trim().max(LONGEST_PROFILE) });

export const TargetMap = z.strictObject({
    summary: text(600).optional().describe('What this code is and does, in two or three sentences.'),
    modules: z
        .array(
            z.strictObject({
                id,
                name: text(60),
                about: text(300),
                paths: z.array(text(200)).min(1).max(20).describe('Folders or files of the module.'),
            }),
        )
        .max(40),
    entries: z.array(z.strictObject({ name: text(80), about: text(300), source: Source })).max(40),
    flows: z
        .array(
            z.strictObject({
                name: text(80),
                steps: z
                    .array(z.strictObject({ about: text(200), source: Source }))
                    .min(2)
                    .max(12),
            }),
        )
        .max(20),
    risks: z.array(z.strictObject({ about: text(300), source: Source })).max(40),
    unknown: z.array(text(300)).max(20).describe('What could not be worked out.'),
    terms: z
        .array(z.strictObject({ word: text(60), means: text(200) }))
        .max(60)
        .default([])
        .describe('The words of this code that a newcomer does not know.'),
});

export const PlannedLesson = z.strictObject({
    id: z.string().regex(LESSON_ID, 'two characters, a hyphen, then small letters, digits and hyphens'),
    title: text(80),
    teaches: concepts.describe('The concepts this lesson explains.'),
    needs: concepts.describe('The concepts it takes as known.'),
    minutes: z.number().min(1).max(30),
    state: z
        .enum(['proposed', 'requested', 'outlined'])
        .optional()
        .describe('Plans of earlier versions say it; nothing reads it.'),
    outline: z
        .strictObject({
            points: z.array(text(200)).min(1).max(12),
            shows: z.array(Source).max(20).describe('The files and lines it will show.'),
            scenes: z.array(text(20)).max(20).describe('The kinds of scene it plans.'),
        })
        .optional()
        .describe(
            'The plan of a lesson that needs one before it is written. The agent reads it when it writes the lesson; the page shows its first four points.',
        ),
});

export type PlannedLesson = z.infer<typeof PlannedLesson>;

export const Programme = z.strictObject({
    budget: z.number().min(0).max(6000).describe('Minutes the viewer wants to spend on the whole course.'),
    modules: z
        .array(
            z.strictObject({
                id,
                title: text(80),
                about: text(300),
                depth: z.enum(DEPTHS),
                was: z
                    .enum(DEPTHS)
                    .optional()
                    .describe(
                        'The depth it had before the viewer left it out on the page, which takes it back to that.',
                    ),
                lessons: z.array(PlannedLesson).max(30),
            }),
        )
        .max(40),
});

export type Plan = z.infer<typeof Programme>;

export const Progress = z.strictObject({
    watched: z.record(z.string(), z.string()),
    replies: z.record(z.string(), z.record(z.string(), z.boolean())).optional(),
    ratings: z.record(z.string(), z.record(z.string(), z.enum(RATINGS))).optional(),
});

export const DOCUMENTS = {
    course: { file: 'course.json', schema: CourseFile },
    profile: { file: 'profile.json', schema: Profile },
    map: { file: 'map.json', schema: TargetMap },
    programme: { file: 'programme.json', schema: Programme },
    progress: { file: 'progress.json', schema: Progress },
};
export type DocumentName = keyof typeof DOCUMENTS;
export type DocumentOf<Name extends DocumentName> = z.infer<(typeof DOCUMENTS)[Name]['schema']>;

export type Documents = { [Name in DocumentName]?: DocumentOf<Name> | null };
