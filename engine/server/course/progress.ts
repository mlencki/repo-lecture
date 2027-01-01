import { existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { DOCUMENTS, type DocumentOf } from '../../shared/course/documents.ts';
import { MadeByNewerTool } from '../../shared/refused.ts';
import { withCourseLock } from '../files/lock.ts';
import type { Course } from './course.ts';
import { readDocument, writeDocument } from './documents.ts';

type Progress = NonNullable<DocumentOf<'progress'>>;

export type Reply = { right: boolean } | { rating: NonNullable<Progress['ratings']>[string][string] };

export const recordWatched = (course: Course, lesson: string, isWatched: boolean): void =>
    changeProgress(course, (progress) => {
        const others = omitKey(progress.watched, lesson);
        return { ...progress, watched: isWatched ? { ...others, [lesson]: new Date().toISOString() } : others };
    });

export function recordReply(course: Course, lesson: string, segment: number, reply: Reply): void {
    changeProgress(course, (progress) =>
        'rating' in reply
            ? { ...progress, ratings: withReply(progress.ratings, lesson, { [segment]: reply.rating }) }
            : { ...progress, replies: withReply(progress.replies, lesson, { [segment]: reply.right }) },
    );
}

/** A new version may ask other things at the same segments. */
export function forgetReplies(course: Course, lesson: string): void {
    if (!existsSync(join(course.dir, DOCUMENTS.progress.file))) return;
    changeProgress(course, (progress) => ({
        ...progress,
        replies: omitKey(progress.replies, lesson),
        ratings: omitKey(progress.ratings, lesson),
    }));
}

/** A damaged file is set aside, so that what comes next can be kept. */
function changeProgress(course: Course, change: (progress: Progress) => Progress): void {
    withCourseLock(course.dir, () => {
        const progress = readOrSetAside(course) ?? { watched: {} };
        writeDocument(course, 'progress', change(progress));
    });
}

function readOrSetAside(course: Course): Progress | null {
    try {
        return readDocument(course, 'progress');
    } catch (error) {
        if (error instanceof MadeByNewerTool) throw error;
        const file = join(course.dir, DOCUMENTS.progress.file);
        if (existsSync(file)) renameSync(file, `${file}.broken`);
        return null;
    }
}

const withReply = <Value>(
    all: Record<string, Record<string, Value>> = {},
    lesson: string,
    reply: Record<string, Value>,
) => ({ ...all, [lesson]: { ...all[lesson], ...reply } });

const omitKey = <Value>(all: Record<string, Value> = {}, key: string): Record<string, Value> =>
    Object.fromEntries(Object.entries(all).filter(([each]) => each !== key));
