import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DOCUMENTS } from '../../shared/course/documents.ts';
import type { Request } from '../../shared/course/requests.ts';
import { Refused } from '../../shared/refused.ts';
import { isReviewed } from '../lesson/review.ts';
import { publishedVersion } from '../lesson/versions.ts';
import { checkCourse } from './check.ts';
import type { Course } from './course.ts';
import { readNotes } from './notes.ts';

export const notReviewedMessage = (lesson: string) =>
    `the lesson ${lesson} did not pass a review as it is now: lecture review ${lesson} says what is open`;

export function assertResultExists(course: Course, request: Request): void {
    // What was made before the agent asked the viewer something counts too. The time of a file may lie a little
    // behind the clock.
    const sinceMs = Date.parse(request.begun ?? request.started ?? '') - 1000;
    const missing = findMissingResult(course, request, sinceMs);
    if (missing) throw new Refused(`this is not done: ${missing}`);
}

function findMissingResult(
    course: Course,
    { kind, lesson = '', module, note }: Request,
    sinceMs: number,
): string | undefined {
    switch (kind) {
        case 'write-lesson':
            return findMissingLesson(course, lesson, sinceMs);
        case 'answer-note':
            if (readNotes(course).find(({ id }) => id === note)?.answer) return undefined;
            return `the note ${note} has no answer: lecture notes answer writes it`;
        case 'refresh-map': {
            const file = module ? `map/${module}.json` : DOCUMENTS.map.file;
            if (!isWrittenSince(join(course.dir, file), sinceMs)) return `${file} was not written`;
            return findErrorIn(course, file);
        }
        case 'revise-programme':
            if (!isWrittenSince(join(course.dir, DOCUMENTS.programme.file), sinceMs))
                return 'programme.json was not written: when nothing can be changed, fail the request and say why';
            return findErrorIn(course, DOCUMENTS.programme.file);
        case 'profile-changed':
        case 'update-tool':
        case 'write-module':
        case 'write-all':
            return undefined;
        default:
            return kind satisfies never;
    }
}

function findMissingLesson(course: Course, id: string, sinceMs: number): string | undefined {
    const published = publishedVersion(course, id);
    if (!published || published.madeAtMs < sinceMs)
        return `the lesson ${id} was not published: lecture build ${id} does that`;
    const text = readFileSync(join(published.dir, 'lesson.json'), 'utf8');
    return isReviewed(course, id, text) ? undefined : notReviewedMessage(id);
}

/** Another file of the course that is damaged is no fault of this request. */
const findErrorIn = (course: Course, file: string): string | undefined =>
    checkCourse(course).errors.find((error) => [`${file}: `, `${file} `].some((start) => error.startsWith(start)));

const isWrittenSince = (file: string, sinceMs: number): boolean =>
    (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= sinceMs;
