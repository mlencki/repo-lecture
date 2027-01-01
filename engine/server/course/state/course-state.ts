// Read from the files each time, so it cannot disagree with the disk.
import { existsSync } from 'node:fs';
import { DOCUMENTS, type DocumentName, type Documents } from '../../../shared/course/documents.ts';
import type { Note } from '../../../shared/course/notes.ts';
import type { QueuedRequest } from '../../../shared/course/requests.ts';
import type { CourseState, CourseStep, LessonState } from '../../../shared/course/state.ts';
import type { Trouble } from '../../../shared/refused.ts';
import { readFolder } from '../../files/read.ts';
import { lessonIds } from '../../lesson/read-lessons.ts';
import type { Course } from '../course.ts';
import { documentRevision, readDocuments } from '../documents.ts';
import { updateNoticeFile } from '../installation.ts';
import { readModuleMaps } from '../module-maps.ts';
import { measureModules } from '../module-sizes.ts';
import { readNotes } from '../notes.ts';
import { keptPlans } from '../plan.ts';
import { agentLastSeenMs } from '../queue/agent-presence.ts';
import { readRequests } from '../queue/request-files.ts';
import { describeAgent } from './agent-state.ts';
import { findCurrentWork } from './current-work.ts';
import { listLessons, readLessonState } from './lesson-state.ts';

export function readCourseState(course: Course): CourseState {
    const { documents, errors, madeByNewerTool } = readDocuments(course);
    const requests = readFolder('queue', () => readRequests(course));
    const written = readFolder('lessons', () => lessonIds(course));
    const notes = readFolder('notes', () => readNotes(course));
    const plans = readFolder('versions/programme', () => keptPlans(course));
    const moduleMaps = readModuleMaps(course, documents.map);

    const queue = requests.items;
    const lessons = listLessons(course, documents.programme, written.items).map((lesson) =>
        readLessonState(course, lesson, { queue, watched: documents.progress?.watched[lesson.id] }),
    );
    const revisions = readRevisions(course);
    return {
        id: course.id,
        name: course.name,
        target: course.targetName,
        documents,
        revisions,
        step: firstOpenStep(documents, revisions, lessons),
        making: {
            map: findCurrentWork(queue, ({ kind, module }) => kind === 'refresh-map' && !module),
            plan: findCurrentWork(queue, ({ kind }) => kind === 'revise-programme'),
        },
        moduleMaps: moduleMaps.maps,
        sizes: measureModules(course, documents.map),
        lessons,
        agent: describeAgent(queue, agentLastSeenMs(course)),
        queue,
        notes: notes.items.map((note) => ({ ...note, work: findWorkOnNote(queue, note) })),
        plans: plans.items,
        problems: [
            ...errors,
            ...[requests.problem, moduleMaps.folderProblem, written.problem, notes.problem, plans.problem].filter(
                (problem) => problem !== undefined,
            ),
        ],
        troubles: findTroubles(course, madeByNewerTool.length > 0 || moduleMaps.isNewer),
        update: existsSync(updateNoticeFile(course)),
    };
}

function readRevisions(course: Course): Record<DocumentName, string> {
    const names = Object.keys(DOCUMENTS) as DocumentName[];
    const revisions = names.map((name) => [name, documentRevision(course, name)]);
    return Object.fromEntries(revisions) as Record<DocumentName, string>;
}

function firstOpenStep(
    documents: Documents,
    revisions: Record<DocumentName, string>,
    lessons: LessonState[],
): CourseStep | undefined {
    if (lessons.some(({ watch }) => watch !== 'nothing')) return undefined;
    if (!revisions.profile) return 'profile';
    return documents.programme ? 'plan' : 'code';
}

const findWorkOnNote = (queue: QueuedRequest[], { id, kind, answer }: Note) =>
    kind === 'question' && !answer ? findCurrentWork(queue, ({ note }) => note === id) : undefined;

function findTroubles({ targetProblem }: Course, isNewer: boolean): Trouble[] {
    const troubles: Trouble[] = [];
    if (isNewer) troubles.push('newer');
    if (targetProblem) troubles.push('moved');
    return troubles;
}
