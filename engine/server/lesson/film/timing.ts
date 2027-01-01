import type { Times } from '../../../shared/lesson/film.ts';
import type { Lesson } from '../../../shared/lesson/schema.ts';
import type { Course } from '../../course/course.ts';
import { CHARACTERS_PER_SECOND, LEAD_SECONDS, PAUSE_SECONDS, readNarration } from '../narration.ts';

type LessonTimes = { narrated: boolean; total: number; segments: Times[] };

/** Estimated from the texts unless the narration was made from these very texts. */
export function lessonTimes(course: Course, lesson: Lesson): LessonTimes {
    const narration = readNarration(course, lesson);
    if (!narration || narration === 'stale') return estimateTimes(lesson);
    const { total, segments } = narration;
    return { narrated: true, total, segments: segments.map(({ hash: _hash, ...times }) => times) };
}

function estimateTimes(lesson: Lesson): LessonTimes {
    let start = 0;
    const segments = lesson.segments.map(({ say, pause = PAUSE_SECONDS }) => {
        const spoken = roundToMs(say.length / CHARACTERS_PER_SECOND);
        const voice = roundToMs(start + LEAD_SECONDS);
        const end = roundToMs(start + LEAD_SECONDS + spoken + pause);
        const times = { start, voice, spoken, end };
        start = end;
        return times;
    });
    return { narrated: false, total: start, segments };
}

const roundToMs = (seconds: number): number => Math.round(seconds * 1000) / 1000;
