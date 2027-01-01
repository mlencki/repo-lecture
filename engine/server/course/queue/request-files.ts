// The folder a request lies in is its state: taking one is a rename, so none is taken twice.

import { mkdirSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
    OPEN_STATES,
    type QueuedRequest,
    REQUEST_STATES,
    Request,
    type RequestState,
} from '../../../shared/course/requests.ts';
import { LESSON_ID } from '../../../shared/course/words.ts';
import { readJsonFolder } from '../../files/read.ts';
import { writeJson } from '../../files/write.ts';
import type { Course } from '../course.ts';

/** An earlier version could leave out the lesson: such a request is shown, but nobody can work on it. */
const OpenRequest = Request.refine(
    ({ kind, lesson }) => kind !== 'write-lesson' || LESSON_ID.test(lesson ?? ''),
    'a lesson to write has an id',
);

const stateDir = (course: Course, state: RequestState) => join(course.dir, 'queue', state);
export const requestFile = (course: Course, state: RequestState, id: string) =>
    join(stateDir(course, state), `${id}.json`);

export function writeRequest(course: Course, state: RequestState, request: Request): Request {
    mkdirSync(stateDir(course, state), { recursive: true });
    writeJson(requestFile(course, state, request.id), request);
    return request;
}

export function moveRequest(course: Course, from: RequestState, to: RequestState, request: Request): Request {
    writeRequest(course, from, request);
    mkdirSync(stateDir(course, to), { recursive: true });
    renameSync(requestFile(course, from, request.id), requestFile(course, to, request.id));
    return request;
}

const readRequestsIn = (course: Course, state: RequestState) =>
    readJsonFolder(stateDir(course, state), OPEN_STATES.includes(state) ? OpenRequest : Request);

export const readRequests = (course: Course): QueuedRequest[] => readRequestsInStates(course, REQUEST_STATES);

/** For whoever asks every second: those that have ended are read by nobody and grow in number. */
export const readOpenRequests = (course: Course): QueuedRequest[] => readRequestsInStates(course, OPEN_STATES);

function readRequestsInStates(course: Course, states: readonly RequestState[]): QueuedRequest[] {
    const found = states.flatMap((state) =>
        readRequestsIn(course, state).items.map((request) => ({
            ...request,
            state,
            quiet: state === 'working' ? minutesWithoutSign(course, request.id) : undefined,
        })),
    );
    // One that moved while the folders were read was found twice: the later folder is right.
    return [...new Map(found.map((request) => [request.id, request])).values()];
}

/** Every sign of life touches the file. */
function minutesWithoutSign(course: Course, id: string): number | undefined {
    const file = statSync(requestFile(course, 'working', id), { throwIfNoEntry: false });
    // The time of a file can lie a moment ahead of the clock.
    return file && Math.max(0, Math.floor((Date.now() - file.mtimeMs) / 60_000));
}

export function brokenRequestFiles(course: Course): string[] {
    return REQUEST_STATES.flatMap((state) =>
        readRequestsIn(course, state).broken.map((name) => `queue/${state}/${name}`),
    );
}
