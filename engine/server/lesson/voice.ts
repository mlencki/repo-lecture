import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { text as readAll } from 'node:stream/consumers';
import { NarrationTimes } from '../../shared/lesson/film.ts';
import type { Lesson } from '../../shared/lesson/schema.ts';
import { Refused, reasonOf } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { createId } from '../files/ids.ts';
import { writeFileAtomically } from '../files/write.ts';
import { parseOrRefuse } from '../parse.ts';
import { ENGINE } from '../paths.ts';
import { parseValidLesson } from './check.ts';
import { LEAD_SECONDS, narrationHash, PAUSE_SECONDS } from './narration.ts';
import { createSpeech } from './spoken.ts';

export const DEFAULT_VOICE = 'am_michael';

type Options = {
    /** One that passed the check; else that of the file is taken. */
    lesson?: Lesson;
    voice?: string;
    speaker?: string[];
    /** When the folder is no longer the caller's, the narration there is left alone. */
    isHeld?(): boolean;
};

async function runSpeaker([command, ...args]: string[], job: object): Promise<string> {
    // What it says while it works, such as that it downloads the model, goes straight to whoever waits.
    const speaker = spawn(command, args, { stdio: ['pipe', 'pipe', 'inherit'] });
    // One that ends before it has read its job says why by how it ends.
    speaker.stdin.on('error', () => {});
    speaker.stdin.end(JSON.stringify(job));
    const [printed, [status, signal]] = await Promise.all([readAll(speaker.stdout), once(speaker, 'close')]);
    if (signal) throw new Error(`it was stopped by ${signal}`);
    if (status) throw new Error(`it ended with status ${status}`);
    return printed;
}

export async function speakLesson(course: Course, id: string, options: Options = {}): Promise<NarrationTimes> {
    // The check also makes sure that the id is the name of the file: all below is written under it.
    const lesson = options.lesson ?? parseValidLesson(course, id).lesson;
    const dir = join(course.draftsDir, id);
    for (const folder of [dir, course.buildDir]) mkdirSync(folder, { recursive: true });
    const sound = join(dir, 'narration.wav');
    const newSound = `${sound}.${createId()}.new`;
    // The voice of the lesson goes first: a narration by another would never be used.
    const voice = lesson.voice ?? options.voice ?? DEFAULT_VOICE;
    const { toSpoken } = createSpeech(course);
    const segments = lesson.segments.map(({ say, pause }) => ({ say: toSpoken(say), pause }));
    try {
        const printed = await runSpeaker(options.speaker ?? ['python3', join(ENGINE, 'voice/voice.py')], {
            voice,
            speed: 1,
            lead: LEAD_SECONDS,
            texts: segments.map(({ say }) => say),
            pauses: segments.map(({ pause = PAUSE_SECONDS }) => pause),
            cache: join(course.buildDir, 'voice-cache'),
            out: newSound,
        });
        const times = JSON.parse(printed);
        const narration = parseOrRefuse(NarrationTimes, {
            voice,
            total: times.total,
            segments: segments.map((segment, index) => ({ ...times.segments[index], hash: narrationHash(segment) })),
        });
        if (options.isHeld?.() === false) throw new Refused('another command makes this lesson now');
        // Only now: a failure above leaves the narration as it was.
        renameSync(newSound, sound);
        writeFileAtomically(join(dir, 'timeline.json'), JSON.stringify(narration));
        return narration;
    } catch (error) {
        throw new Error(`the voice failed: ${reasonOf(error)}`);
    } finally {
        rmSync(newSound, { force: true });
    }
}
