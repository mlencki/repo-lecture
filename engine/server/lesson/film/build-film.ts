import { spaced } from '../../../scenes/code/layout.ts';
import { excerptsOf, hooksOf, type Scene } from '../../../scenes/schemas.ts';
import { resolveCues } from '../../../shared/lesson/cues.ts';
import type { Film, FilmSegment } from '../../../shared/lesson/film.ts';
import type { Lesson, Segment } from '../../../shared/lesson/schema.ts';
import { withFormatNumber } from '../../../shared/stored.ts';
import type { Course } from '../../course/course.ts';
import { resolveEvidence, type SegmentEvidence } from '../evidence.ts';
import { createExcerptHasher } from '../freshness.ts';
import { splitCaptions } from './captions.ts';
import { type TokenizedFile, tokenizeLines, tokenizeShownFiles } from './code-tokens.ts';
import { createExtras, createFilmSource } from './target-source.ts';
import { lessonTimes } from './timing.ts';

export async function buildFilm(course: Course, lesson: Lesson): Promise<Film> {
    const { total, narrated, segments: times } = lessonTimes(course, lesson);
    const source = createFilmSource(course);
    const files = await tokenizeShownFiles(lesson, source);
    const evidence = resolveEvidence(lesson);
    const scenes = scenesOnStage(lesson);
    const extras = createExtras();
    for (const { scene } of lesson.segments) if (scene) hooksOf(scene).film?.(scene, extras, source);
    const segments: FilmSegment[] = [];
    for (const [index, segment] of lesson.segments.entries()) {
        const scene = scenes[index];
        segments.push({ ...times[index], ...(await describeSegment(segment, scene, evidence[index])) });
    }
    return withFormatNumber('film', {
        id: lesson.id,
        version: 1,
        module: lesson.module,
        title: lesson.title,
        target: course.targetName,
        total,
        fps: 30,
        narrated,
        segments,
        code: collectDrawnCode(scenes, files),
        ...Object.fromEntries(Object.entries(extras).filter(([, held]) => Object.keys(held).length)),
        cited: collectCited(course, evidence),
    });
}

function scenesOnStage({ segments }: Lesson): Scene[] {
    let scene = segments[0].scene as Scene;
    return segments.map((segment) => {
        scene = segment.scene ?? scene;
        return scene;
    });
}

async function describeSegment(segment: Segment, scene: Scene, evidence: SegmentEvidence) {
    const written = hooksOf(scene).written?.(scene);
    return {
        scene,
        captions: splitCaptions(segment.show ?? segment.say),
        guess: Array.isArray(evidence) && evidence.some(({ level }) => level === 'guess'),
        keeps: segment.scene ? undefined : (true as const),
        cues: segment.scene && resolveCues(segment.scene, segment.say).cues,
        written: written && (await tokenizeLines(written.lines.map(spaced), written.file)),
    };
}

/**
 * Only the lines that are drawn, which were checked for secrets, go into the film. The others stay empty, so every
 * line keeps its number.
 */
function collectDrawnCode(scenes: Scene[], files: Map<string, TokenizedFile>): Film['code'] {
    // Without a prototype: a file may be named like anything, `constructor` too.
    const code: Film['code'] = Object.create(null);
    for (const { file, rows } of scenes.flatMap(excerptsOf)) {
        const { rows: tokens, lineCount } = files.get(file) as TokenizedFile;
        code[file] ??= { lines: Array.from({ length: lineCount }, () => []) };
        const [first, last] = rows(lineCount);
        for (let line = first; line <= last; line++) code[file].lines[line - 1] = tokens[line - 1];
    }
    return code;
}

/** A commit never changes: only lines can go stale. */
function collectCited(course: Course, evidence: SegmentEvidence[]): Film['cited'] {
    const hashExcerpt = createExcerptHasher(course.target);
    const cited = new Map<string, Film['cited'][number]>();
    for (const each of evidence.flatMap((resting) => (Array.isArray(resting) ? resting : []))) {
        if ('commit' in each) continue;
        const { file, lines } = each;
        const mark = hashExcerpt(each);
        if (mark) cited.set(JSON.stringify([file, lines]), { file, lines, mark });
    }
    return [...cited.values()];
}
