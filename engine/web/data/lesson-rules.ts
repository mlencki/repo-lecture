import type { CourseState, LessonState } from '../../shared/course/state.ts';
import { placeLeft } from './kept-in-browser.ts';

/** All but those the viewer left out with their module. */
export const includedLessons = (course: CourseState): LessonState[] =>
    course.lessons.filter((lesson) => !lesson.skipped);

export const minutesOf = (course: CourseState): number =>
    Math.round(includedLessons(course).reduce((sum, { minutes = 0 }) => sum + minutes, 0));

export const canWatch = ({ watch }: LessonState): boolean => watch === 'ready' || watch === 'changed';

export function nextLesson(course: CourseState): LessonState | undefined {
    const watchable = includedLessons(course).filter(canWatch);
    return watchable.find((lesson) => !lesson.watched) ?? watchable[0];
}

/** The first lesson to watch that teaches what `lesson` takes as known and no lesson the viewer watched has taught. */
export function lessonToWatchFirst(course: CourseState, lesson: LessonState): LessonState | undefined {
    const learned = course.lessons.filter(({ watched }) => watched).flatMap(({ planned }) => planned?.teaches ?? []);
    const missing = lesson.planned?.needs.filter((concept) => !learned.includes(concept)) ?? [];
    return includedLessons(course).find(
        (other) =>
            other.id !== lesson.id &&
            canWatch(other) &&
            other.planned?.teaches.some((concept) => missing.includes(concept)),
    );
}

/** Where the viewer left the course, in the form of the address; nothing when that lesson is watched to its end or cannot be watched now. */
export function unfinishedPlace(course: CourseState): string | undefined {
    const place = placeLeft(course.id);
    const lesson = course.lessons.find(({ id }) => id === place.split('@')[0]);
    return lesson && canWatch(lesson) && !lesson.watched ? place : undefined;
}
