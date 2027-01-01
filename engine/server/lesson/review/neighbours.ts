import type { Course } from '../../course/course.ts';
import { readReadableDocument } from '../../course/documents.ts';
import { lessonIds, readLesson } from '../read-lessons.ts';

export type Neighbours = { beside: string[]; others: string[] };

export function findNeighbours(course: Course, id: string): Neighbours {
    const modules = readReadableDocument(course, 'programme')?.modules ?? [];
    const lessonsByModule = modules.map(({ lessons }) => lessons.map((lesson) => lesson.id));
    const planned = lessonsByModule.flat();
    const written = lessonIds(course);
    const order = planned.includes(id) ? planned.filter((other) => written.includes(other)) : written;
    const ownModule = lessonsByModule.find((lessons) => lessons.includes(id)) ?? [];
    const place = order.indexOf(id);
    const isBeside = (other: string) => ownModule.includes(other) || Math.abs(order.indexOf(other) - place) === 1;
    const around = order.filter((other) => other !== id);
    return { beside: around.filter(isBeside), others: around.filter((other) => !isBeside(other)) };
}

export function quoteLesson(course: Course, id: string): string[] {
    try {
        const { title, segments } = readLesson(course, id);
        return ['', `### ${id}: ${title}`, '', segments.map(({ say }) => say).join(' ')];
    } catch {
        return [];
    }
}
