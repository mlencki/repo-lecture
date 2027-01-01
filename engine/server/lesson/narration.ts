import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NarrationTimes } from '../../shared/lesson/film.ts';
import type { Lesson, Segment } from '../../shared/lesson/schema.ts';
import type { Course } from '../course/course.ts';
import { createSpeech, type Speech } from './spoken.ts';
import { NARRATION_FILES } from './versions.ts';

// The picture changes a moment before the voice begins, and rests a moment after it.
export const LEAD_SECONDS = 0.3;
export const PAUSE_SECONDS = 0.5;
export const CHARACTERS_PER_SECOND = 15;

/** The usual rest is left out: narrations made before rests were hashed are still used. */
export const narrationHash = ({ say, pause = PAUSE_SECONDS }: Pick<Segment, 'say' | 'pause'>) =>
    createHash('sha256')
        .update(pause === PAUSE_SECONDS ? say : `${say}\0${pause}`)
        .digest('hex')
        .slice(0, 16);

/** 'stale': made from other texts, spoken forms or rests, or by another voice than the lesson names. */
export function readNarration(
    course: Course,
    lesson: Lesson,
    speech: Speech = createSpeech(course),
): NarrationTimes | 'stale' | undefined {
    const dir = join(course.draftsDir, lesson.id);
    // Times without their sound would give a film that claims a voice and has none.
    if (!NARRATION_FILES.every((name) => existsSync(join(dir, name)))) return undefined;
    const narration = readTimes(join(dir, 'timeline.json'));
    return narration && isNarrationOf(narration, lesson, speech) ? narration : 'stale';
}

function readTimes(file: string): NarrationTimes | undefined {
    try {
        return NarrationTimes.parse(JSON.parse(readFileSync(file, 'utf8')));
    } catch {
        return undefined;
    }
}

function isNarrationOf({ voice, segments }: NarrationTimes, lesson: Lesson, { toSpoken }: Speech): boolean {
    if (segments.length !== lesson.segments.length) return false;
    if (lesson.voice && lesson.voice !== voice) return false;
    return lesson.segments.every(({ say, pause }, index) => {
        return segments[index].hash === narrationHash({ say: toSpoken(say), pause });
    });
}
