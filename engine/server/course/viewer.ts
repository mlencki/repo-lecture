import type { DocumentOf } from '../../shared/course/documents.ts';
import { type SwitchedKinds, withKindsSwitched } from '../../shared/course/kinds-off.ts';
import type { Note, NoteInput } from '../../shared/course/notes.ts';
import { isOpen, type Request } from '../../shared/course/requests.ts';
import { MadeByNewerTool, Refused } from '../../shared/refused.ts';
import { withCourseLock } from '../files/lock.ts';
import { publishedVersion } from '../lesson/versions.ts';
import type { Course } from './course.ts';
import { documentRevision, readDocument, replaceDocument, writeDocument } from './documents.ts';
import { addNote, removeNote } from './notes.ts';
import { type Reply, recordReply } from './progress.ts';
import { addMissingLessons, addRequest, requestNextStep } from './queue/add.ts';
import { cancelRequest } from './queue/cancel.ts';
import { readRequests } from './queue/request-files.ts';

export function saveProfile(course: Course, revision: string, profile: DocumentOf<'profile'>): string {
    const newRevision = replaceDocument(course, 'profile', revision, profile);
    if (newRevision !== revision) {
        // Without a plan there is nothing to fit to the new profile: the plan is what comes next.
        if (documentRevision(course, 'programme')) addRequest(course, { kind: 'profile-changed' });
        else requestNextStep(course);
    }
    return newRevision;
}

export function switchKinds(course: Course, switched: SwitchedKinds): void {
    withCourseLock(course.dir, () => {
        const settings = readSettings(course);
        writeDocument(course, 'course', { ...settings, without: withKindsSwitched(settings.without, switched) });
    });
}

function readSettings(course: Course): NonNullable<DocumentOf<'course'>> {
    try {
        const settings = readDocument(course, 'course');
        if (settings) return settings;
    } catch (error) {
        if (error instanceof MadeByNewerTool) throw error;
    }
    throw new Refused(
        'The settings of this course are damaged, so this cannot be changed. Your agent can repair them.',
    );
}

export function askForMissingLessons(course: Course): Request[] {
    return withCourseLock(course.dir, () => {
        const planned = (readDocument(course, 'programme')?.modules ?? []).flatMap(({ lessons }) => lessons);
        const made = planned.map(({ id }) => id).filter((id) => publishedVersion(course, id));
        return addMissingLessons(course, made);
    });
}

export function writeNote(course: Course, input: NoteInput): Note {
    return withCourseLock(course.dir, () => {
        const note = addNote(course, input);
        if (note.kind !== 'question') return note;
        try {
            addRequest(course, { kind: 'answer-note', note: note.id, lesson: note.lesson });
            return note;
        } catch (error) {
            // Left where it is, it would be written down again with every attempt, and answered by nobody.
            removeNote(course, note.id);
            throw error;
        }
    });
}

export function deleteNote(course: Course, id: string): void {
    removeNote(course, id);
    for (const request of readRequests(course))
        if (request.note === id && isOpen(request)) cancelRequest(course, request.id);
}

/** A reply to an older version is dropped: the newest may ask something else at that segment. */
export function keepReply(
    course: Course,
    { lesson, version, segment, ...reply }: { lesson: string; version: number; segment: number } & Reply,
): void {
    if (version === publishedVersion(course, lesson)?.version) recordReply(course, lesson, segment, reply as Reply);
}
