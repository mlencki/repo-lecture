import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { Refused } from '../../../shared/refused.ts';
import type { Course } from '../course.ts';
import { readOpenRequests } from './request-files.ts';
import { claimableRequests } from './rules.ts';

const POLL_INTERVAL_MS = 1000;

/** Agents cut a command after two minutes. A longer wait is this one repeated by `lecture` on the host. */
const LONGEST_WAIT_MS = 100_000;

/** Takes nothing: whoever asked may be gone by then. */
export async function waitForRequest(
    course: Course,
    longestMs = LONGEST_WAIT_MS,
    caller?: AbortSignal,
): Promise<boolean> {
    const end = Date.now() + longestMs;
    while (true) {
        // The page must not go on saying that an agent is there.
        if (caller?.aborted) return false;
        if (!existsSync(join(course.dir, 'course.json'))) throw new Refused('this course was deleted');
        recordAgentSeen(course);
        if (claimableRequests(readOpenRequests(course)).length) return true;
        if (Date.now() >= end) return false;
        await sleep(POLL_INTERVAL_MS);
    }
}

const lastSeenFile = (course: Course) => join(course.dir, 'queue', 'heard');

export function recordAgentSeen(course: Course): void {
    mkdirSync(join(course.dir, 'queue'), { recursive: true });
    writeFileSync(lastSeenFile(course), '');
}

export const agentLastSeenMs = (course: Course): number | undefined =>
    statSync(lastSeenFile(course), { throwIfNoEntry: false })?.mtimeMs;
