// Where in the course the viewer is, as the address says it after the #. Addresses that somebody kept go on working.
import { useSyncExternalStore } from 'react';
import type { CourseState } from '../../shared/course/state.ts';
import { LESSON_ID } from '../../shared/course/words.ts';
import { nextLesson, unfinishedPlace } from '../data/lesson-rules.ts';
import { SITE } from '../data/site.ts';

const PLAIN_VIEWS = ['start', 'plan', 'notes', 'profile', 'scenes'] as const;

export type Place =
    /** #01-01-an-order@15: from the second 15 on. */
    | { view: 'lesson'; lesson: string; from: number }
    /** #code/orders */
    | { view: 'code'; page: string }
    | { view: (typeof PLAIN_VIEWS)[number] };

/** Nothing when the address names no place there is. A site has only what can be watched, and the code. */
export function placeIn(hash: string): Place | undefined {
    const [lesson, second] = hash.split('@');
    if (LESSON_ID.test(lesson)) return { view: 'lesson', lesson, from: Number(second) || 0 };
    const [name, ...page] = hash.split('/');
    if (name === 'code') return { view: name, page: page.join('/') };
    const view = PLAIN_VIEWS.find((each) => each === name);
    return view && !SITE ? { view } : undefined;
}

export function entranceOf(course: CourseState): string {
    const next = nextLesson(course);
    if (next) return unfinishedPlace(course) ?? next.id;
    return course.step && course.step !== 'plan' ? 'start' : 'plan';
}

function onHashChange(listener: () => void): () => void {
    addEventListener('hashchange', listener);
    return () => removeEventListener('hashchange', listener);
}

export const useHash = (): string => useSyncExternalStore(onHashChange, () => location.hash.slice(1));
