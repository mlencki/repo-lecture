import type { Film } from '../../shared/lesson/film.ts';
import type { Course } from '../course/course.ts';
import { readReadableDocument } from '../course/documents.ts';

function formatLength(segments: number, minutes: number, planned?: number): string {
    const length = `${segments} segments, ${minutes.toFixed(1)} min`;
    if (!planned || Math.abs(minutes - planned) <= planned / 4) return length;
    return `${length} (the plan says ${planned}: ${minutes < planned ? 'write more' : 'shorten it'}, or correct the plan)`;
}

const plannedMinutes = (course: Course, id: string): number | undefined =>
    readReadableDocument(course, 'programme')
        ?.modules.flatMap((module) => module.lessons)
        .find((lesson) => lesson.id === id)?.minutes;

export const describeLength = (course: Course, id: string, { segments, total }: Film): string =>
    formatLength(segments.length, total / 60, plannedMinutes(course, id));

export const describeDraftLength = (course: Course, id: string, film: Film): string =>
    `${describeLength(course, id, film)}${film.narrated ? '' : ', times estimated from the texts'}`;
