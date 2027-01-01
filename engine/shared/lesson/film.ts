// The page draws only what is here. An unknown field is passed over: a newer tool may have written it.
import { z } from 'zod';
import { KINDS, Scene } from '../../scenes/schemas.ts';
import { Damaged, MadeByNewerTool } from '../refused.ts';
import { toCurrentFormat } from '../stored.ts';

/** The theme gives the colour, so one film serves every theme. */
export const Token = z.object({
    text: z.string(),
    kind: z.enum(['keyword', 'function', 'string', 'number', 'comment', 'plain']),
});
export type Token = z.infer<typeof Token>;

/** Seconds into the film; `spoken` is a length. */
export const Times = z.object({ start: z.number(), voice: z.number(), spoken: z.number(), end: z.number() });
export type Times = z.infer<typeof Times>;

/** Only the kind is checked: a film made before a rule was added is still one to watch. */
const FilmScene = z.union([Scene, z.looseObject({ type: z.enum(Object.keys(KINDS)) }) as unknown as typeof Scene]);

export const FilmSegment = Times.extend({
    scene: FilmScene,
    /** `from` and `to` are shares of the spoken time. */
    captions: z.array(z.object({ text: z.string(), from: z.number(), to: z.number() })),
    /** Inferred, and not read or run: the stage says so. */
    guess: z.boolean(),
    /** `scene` is the one before it, and the picture holds. */
    keeps: z.literal(true).optional(),
    /** For each thing the scene lists, the share of the voice at which it is spoken about. */
    cues: z.array(z.number()).optional(),
    /** The code of a morph scene, which may stand in no file. */
    written: z.array(z.array(Token)).optional(),
});
export type FilmSegment = z.infer<typeof FilmSegment>;

export const Film = z.object({
    id: z.string(),
    module: z.string(),
    title: z.string(),
    target: z.string(),
    total: z.number(),
    fps: z.literal(30),
    narrated: z.boolean(),
    version: z
        .number()
        .int()
        .optional()
        .describe('Which making of the lesson this is; an older one stays to be watched.'),
    segments: z.array(FilmSegment),
    code: z.record(z.string(), z.object({ lines: z.array(z.array(Token)) })),
    /** Of a file seen from far away: the indent and the length of each line. */
    shapes: z.record(z.string(), z.array(z.tuple([z.number(), z.number()]))).optional(),
    /** By "name in file": the lines it stands on. */
    uses: z.record(z.string(), z.array(z.number())).optional(),
    /** Whole, so that the page asks the target for nothing. */
    pictures: z.record(z.string(), z.object({ data: z.string(), width: z.number(), height: z.number() })).optional(),
    histories: z
        .record(
            z.string(),
            z.object({ from: z.string(), to: z.string(), counts: z.array(z.number()), whole: z.boolean() }),
        )
        .optional(),
    /** By folder, "" for all of the target: its code in bytes, in groups of tiles. */
    maps: z
        .record(
            z.string(),
            z.object({
                files: z.number(),
                commits: z.number().optional(),
                groups: z.array(
                    z.object({
                        path: z.string(),
                        tiles: z.array(
                            z.object({ path: z.string(), size: z.number(), changes: z.number().optional() }),
                        ),
                    }),
                ),
            }),
        )
        .optional(),
    earlier: z.record(z.string(), z.string()).optional(),
    /** When the text of one changes, the film is stale. */
    cited: z.array(z.object({ file: z.string(), lines: z.tuple([z.number(), z.number()]), mark: z.string() })),
});
export type Film = z.infer<typeof Film>;

const SceneKinds = z.object({ segments: z.array(z.object({ scene: z.object({ type: z.string() }) })) });

/** No kind of scene is ever taken away, so an unknown one is newer. */
export function parseFilm(file: unknown): Film {
    const film = toCurrentFormat('film', file);
    const kinds = SceneKinds.safeParse(film);
    if (kinds.data?.segments.some(({ scene }) => !Object.hasOwn(KINDS, scene.type))) throw new MadeByNewerTool();
    const parsed = Film.safeParse(film);
    if (!parsed.success) throw new Damaged(`not a film: ${z.prettifyError(parsed.error)}`);
    return parsed.data;
}

/** With the hash of the text each segment was spoken from. */
export const NarrationTimes = z.strictObject({
    voice: z.string(),
    total: z.number(),
    segments: z.array(Times.extend({ hash: z.string() })),
});
export type NarrationTimes = z.infer<typeof NarrationTimes>;

export function segmentIndexAt(film: Film, time: number): number {
    return Math.max(
        0,
        film.segments.findLastIndex((segment) => segment.start <= time),
    );
}

/** Itself, or the one whose scene it keeps: movement and exercises go by the times of that one. */
export function sceneSegmentIndex(film: Film, index: number): number {
    let first = index;
    while (first > 0 && film.segments[first].keeps) first--;
    return first;
}

/**
 * Near its end, when all has arrived. An exercise is taken when its voice ends, before a video begins to show the
 * answer; without a rest a moment earlier, since the end already belongs to the next segment.
 */
export function stillTime(segment: FilmSegment): number {
    const { asks } = KINDS[segment.scene.type].meta as { asks?: true };
    return asks && !segment.keeps
        ? Math.min(segment.voice + segment.spoken, segment.end - 0.01)
        : segment.start + (segment.end - segment.start) * 0.95;
}
