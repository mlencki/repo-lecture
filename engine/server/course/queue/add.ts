import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DOCUMENTS, type DocumentName } from '../../../shared/course/documents.ts';
import { isOpen, type Request, RequestInput, type RequestKind } from '../../../shared/course/requests.ts';
import { MadeByNewerTool, Refused } from '../../../shared/refused.ts';
import { createId } from '../../files/ids.ts';
import { withCourseLock } from '../../files/lock.ts';
import { lessonIds } from '../../lesson/read-lessons.ts';
import { parseOrRefuse } from '../../parse.ts';
import type { Course } from '../course.ts';
import { readDocument, readReadableDocument } from '../documents.ts';
import { existingNoteFile } from '../notes.ts';
import { readRequests, writeRequest } from './request-files.ts';
import { isSameRequest, mergeRequest } from './rules.ts';

type RequestOptions = {
    /** These go after all other requests. */
    isBulk?: boolean;
};

/** A request that waits takes up the new comment; one that is worked on is asked for again only for a new comment. */
export function addRequest(course: Course, input: RequestInput, { isBulk = false }: RequestOptions = {}): Request {
    const wanted = parseOrRefuse(RequestInput, input);
    const comment = 'comment' in wanted ? wanted.comment : undefined;
    assertSubjectExists(course, wanted);
    return withCourseLock(course.dir, () => {
        const same = readRequests(course).filter((request) => isOpen(request) && isSameRequest(request, wanted));
        const waiting = same.find(({ state }) => state === 'waiting');
        if (waiting) return writeRequest(course, 'waiting', mergeRequest(waiting, { comment, isBulk }));
        if (same.length && !comment) return same[0];
        return writeRequest(course, 'waiting', {
            ...wanted,
            id: createId(),
            created: new Date().toISOString(),
            rest: isBulk || undefined,
        });
    });
}

function assertSubjectExists(course: Course, wanted: RequestInput): void {
    if ('lesson' in wanted && wanted.lesson) assertLessonCanBeRequested(course, wanted.kind, wanted.lesson);
    if ('note' in wanted) existingNoteFile(course, wanted.note);
    if (!('module' in wanted) || wanted.module === undefined) return;
    if (!readReadableDocument(course, 'map')?.modules.some(({ id }) => id === wanted.module))
        throw new Refused(`there is no module ${wanted.module} in the map`);
}

function assertLessonCanBeRequested(course: Course, kind: RequestKind, id: string): void {
    // What was watched can be asked about whatever became of the plan.
    const readPlan = kind === 'answer-note' ? readReadableDocument : readDocument;
    const module = readPlan(course, 'programme')?.modules.find(({ lessons }) =>
        lessons.some((lesson) => lesson.id === id),
    );
    if (!module && !lessonIds(course).includes(id)) throw new Refused('this lesson is not in the course');
    if (kind === 'write-lesson' && module?.depth === 'skip')
        throw new Refused(`this lesson is in "${module.title}", which is skipped: include it in the plan first`);
}

export function addMissingLessons(course: Course, made: string[], moduleId?: string): Request[] {
    return (readDocument(course, 'programme')?.modules ?? [])
        .filter(({ id, depth }) => depth !== 'skip' && (!moduleId || id === moduleId))
        .flatMap(({ lessons }) => lessons)
        .filter(({ id }) => !made.includes(id))
        .map(({ id }) => addRequest(course, { kind: 'write-lesson', lesson: id }, { isBulk: true }));
}

/** First the map; then, once the viewer gave or skipped the profile, the plan. */
export function requestNextStep(course: Course): void {
    if (isToBeWritten(course, 'map')) addRequest(course, { kind: 'refresh-map' });
    else if (existsSync(join(course.dir, DOCUMENTS.profile.file)) && isToBeWritten(course, 'programme'))
        addRequest(course, { kind: 'revise-programme' });
}

/** One that a newer tool wrote is there, and this one may not write over it. */
function isToBeWritten(course: Course, name: DocumentName): boolean {
    try {
        return !readDocument(course, name);
    } catch (error) {
        return !(error instanceof MadeByNewerTool);
    }
}
