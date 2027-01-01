// The page and the commands of the agent are programs of their own and change the same files: these locks keep them apart.
import { existsSync, mkdirSync, renameSync, rmdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Refused } from '../../shared/refused.ts';
import { createId } from './ids.ts';
import { fileNamesIn } from './read.ts';

type Lock = { sign(): void; isHeld(): boolean; release(): void };

const removeIfEmpty = (folder: string) => {
    try {
        rmdirSync(folder);
    } catch {
        // It is gone, or somebody's again.
    }
};

/**
 * A lock is a folder with one file, named after its owner and put in place with it. Only the file of an owner that
 * was seen is removed, so whoever is late to give a lock back, or to take one that was left, cannot take it from
 * the next owner.
 */
function takeLock(folder: string, abandonedAfterMs: number): Lock | undefined {
    for (const owner of fileNamesIn(folder, '')) {
        const lastSignMs = statSync(join(folder, owner), { throwIfNoEntry: false })?.mtimeMs ?? 0;
        if (Date.now() - lastSignMs <= abandonedAfterMs) return undefined;
        rmSync(join(folder, owner), { force: true });
    }
    removeIfEmpty(folder);
    const owner = createId();
    const aside = `${folder}.${owner}`;
    mkdirSync(aside);
    writeFileSync(join(aside, owner), '');
    try {
        renameSync(aside, folder);
    } catch (error) {
        rmSync(aside, { recursive: true, force: true });
        if (['ENOTEMPTY', 'EEXIST'].includes((error as NodeJS.ErrnoException).code ?? '')) return undefined;
        throw error;
    }
    const mine = join(folder, owner);
    return {
        isHeld: () => existsSync(mine),
        sign() {
            try {
                utimesSync(mine, new Date(), new Date());
            } catch {
                // It was taken over: isHeld says so.
            }
        },
        release() {
            rmSync(mine, { force: true });
            removeIfEmpty(folder);
        },
    };
}

/** What is done under it takes milliseconds: an older lock was left by a program that was killed. */
const LEFT_BEHIND_AFTER_MS = 10_000;
const RETRY_AFTER_MS = 10;
const foldersLockedHere = new Set<string>();

/** Whoever holds the lock already goes on under it. */
export function withCourseLock<Result>(dir: string, work: () => Result): Result {
    if (foldersLockedHere.has(dir)) return work();
    let lock = takeLock(join(dir, '.lock'), LEFT_BEHIND_AFTER_MS);
    while (!lock) {
        sleepSync(RETRY_AFTER_MS);
        lock = takeLock(join(dir, '.lock'), LEFT_BEHIND_AFTER_MS);
    }
    foldersLockedHere.add(dir);
    try {
        return work();
    } finally {
        foldersLockedHere.delete(dir);
        lock.release();
    }
}

const sleepSync = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export type SignsOfLife = { everyMs: number; killedAfterMs: number };
const SIGNS_OF_LIFE: SignsOfLife = { everyMs: 5_000, killedAfterMs: 60_000 };

/** `isHeld`: a computer that slept gave no signs, and another program may have the folder now. */
export async function withLongLock<Result>(
    dir: string,
    refusal: string,
    work: (isHeld: () => boolean) => Promise<Result>,
    { everyMs, killedAfterMs } = SIGNS_OF_LIFE,
): Promise<Result> {
    mkdirSync(dir, { recursive: true });
    const lock = takeLock(join(dir, '.lock'), killedAfterMs);
    if (!lock) throw new Refused(refusal);
    const signs = setInterval(lock.sign, everyMs);
    try {
        return await work(lock.isHeld);
    } finally {
        clearInterval(signs);
        lock.release();
    }
}
