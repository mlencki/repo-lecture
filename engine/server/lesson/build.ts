import { rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Film } from '../../shared/lesson/film.ts';
import { Refused } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { type SignsOfLife, withLongLock } from '../files/lock.ts';
import { fileNamesIn } from '../files/read.ts';
import { parseValidLesson, type ValidLesson } from './check.ts';
import { prepareDraft } from './prepare.ts';
import { publish } from './versions.ts';
import { speakLesson } from './voice.ts';

const KEEP_ALIVE_EVERY_MS = 60_000;

type Options = {
    voice?: string;
    speaker?: string[];
    silent?: boolean;
    /** The lesson as it was read already; else it is read here. */
    valid?: ValidLesson;
    /** Called while the lesson is spoken, and before it is published, where what it throws stops the publishing. */
    keepAlive?(): unknown;
    keepAliveEveryMs?: number;
    /** Called last, when the film shows the target as it is by then. */
    assertPublishable?(): void;
    signsOfLife?: SignsOfLife;
};

/** Works on the text as it was at the start: the file may be changed while the lesson is spoken. */
export async function buildLesson(
    course: Course,
    id: string,
    options: Options = {},
): Promise<{ film: Film; version: number }> {
    const { text, lesson } = options.valid ?? parseValidLesson(course, id);
    const dir = join(course.draftsDir, id);
    const busy = `${id} is being built by another command, which may go on after the one who ran it is gone: build it again when that has ended`;
    const speakAndPublish = async (isHeld: () => boolean) => {
        const assertStillHeld = () => {
            if (isHeld()) return;
            throw new Refused(
                `${id} was taken over by another command, which builds it now: nothing was published here`,
            );
        };
        removeUnfinishedSound(dir);
        if (!options.silent) {
            await keepAliveDuring(speakLesson(course, id, { ...options, lesson, isHeld }), options).catch((error) => {
                // The other command removes what was being spoken here: that is no fault of the voice.
                assertStillHeld();
                throw error;
            });
        }
        assertStillHeld();
        // Checked once more: the target may have changed while the voice spoke.
        const film = await prepareDraft(course, id, text);
        if (!options.silent && !film.narrated)
            throw new Refused('how the voice says the words of this course was changed while it spoke: build it again');
        await options.keepAlive?.();
        options.assertPublishable?.();
        assertStillHeld();
        return { film, version: publish(course, { id, text, film, dir }) };
    };
    return withLongLock(dir, busy, speakAndPublish, options.signsOfLife);
}

function removeUnfinishedSound(dir: string): void {
    const unfinished = ['.new', '.part'].flatMap((ending) => fileNamesIn(dir, ending));
    for (const name of unfinished) rmSync(join(dir, name), { force: true });
}

async function keepAliveDuring<Result>(
    work: Promise<Result>,
    { keepAlive, keepAliveEveryMs = KEEP_ALIVE_EVERY_MS }: Options,
): Promise<Result> {
    const timer = setInterval(async () => {
        try {
            await keepAlive?.();
        } catch {
            // Told before the publishing: until then the server may be back.
        }
    }, keepAliveEveryMs);
    try {
        return await work;
    } finally {
        clearInterval(timer);
    }
}
