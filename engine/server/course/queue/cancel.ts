import { existsSync, rmSync } from 'node:fs';
import type { Plan } from '../../../shared/course/documents.ts';
import { isOpen } from '../../../shared/course/requests.ts';
import { Refused } from '../../../shared/refused.ts';
import { withCourseLock } from '../../files/lock.ts';
import type { Course } from '../course.ts';
import { readReadableDocument } from '../documents.ts';
import { readRequests, requestFile } from './request-files.ts';

export function cancelRequest(course: Course, id: string): void {
    withCourseLock(course.dir, () => {
        const found = readRequests(course).find((request) => request.id === id && isOpen(request));
        if (!found) throw new Refused('this is no longer waiting or being done');
        rmSync(requestFile(course, found.state, id));
    });
}

export function cancelBulkRequests(course: Course): void {
    withCourseLock(course.dir, () => {
        for (const { id, state, rest } of readRequests(course)) {
            if (rest && state === 'waiting') rmSync(requestFile(course, state, id));
        }
    });
}

export function removeObsoleteRequests(course: Course): void {
    withCourseLock(course.dir, () => {
        const waiting = readRequests(course).filter(
            ({ state, kind }) => state === 'waiting' && kind === 'write-lesson',
        );
        // A plan that cannot be read keeps nobody from the other requests: one of them may be to repair it.
        if (!waiting.length) return;
        const plan = readReadableDocument(course, 'programme');
        for (const { id, lesson = '' } of waiting) {
            if (!isLessonWanted(course, plan, lesson)) rmSync(requestFile(course, 'waiting', id));
        }
    });
}

/** A lesson that is in no plan is wanted for as long as it has a file. */
function isLessonWanted(course: Course, plan: Plan | null, id: string): boolean {
    if (!plan) return true;
    const module = plan.modules.find(({ lessons }) => lessons.some((lesson) => lesson.id === id));
    return module ? module.depth !== 'skip' : existsSync(course.lessonFile(id));
}
