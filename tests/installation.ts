// Installations made from the demo, for the tests of both runners. Nothing here knows a runner: whoever makes
// something is given the way to remove it.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import type { Course } from '../engine/server/course/course.ts';
import { chooseCourse, openInstallation } from '../engine/server/course/installation.ts';
import { createBuiltFront, type MakeFront } from '../engine/server/http/front.ts';
import { createPageServer } from '../engine/server/http/server.ts';
import { buildLesson } from '../engine/server/lesson/build.ts';
import { narrationHash } from '../engine/server/lesson/narration.ts';

export const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const DEMO = join(ROOT, 'examples/demo');
// What was built or surveyed from the demo on this computer is not part of it.
const LEFT_OUT = ['build', 'drafts', 'versions', 'facts', 'target'].map((name) => join(DEMO, name));

export type Env = Record<string, string | undefined>;

export function emptyFolder(name: string): { dir: string; remove(): void } {
    const dir = join(mkdtempSync(join(tmpdir(), 'lecture-')), name);
    mkdirSync(dir);
    return { dir, remove: () => rmSync(resolve(dir, '..'), { recursive: true, force: true }) };
}

/** The environment that points the tool at an installation. The settings of the container a test runs in are left out. */
export const envOf = (root: string): Env => ({
    LECTURE_COURSES: join(root, 'courses'),
    LECTURE_REPOS: join(root, 'repos'),
});

/** Adds a copy of the demo to an installation: the course in `courses`, its repository beside it in `repos`. */
export function addDemo(root: string, name: string): { dir: string; target: string } {
    const [dir, target] = [join(root, 'courses', name), join(root, 'repos', name)];
    cpSync(DEMO, dir, { recursive: true, filter: (from) => !LEFT_OUT.includes(from) });
    cpSync(join(DEMO, 'target'), target, { recursive: true });
    return { dir, target };
}

/** The only course of an installation. */
export const course = (env: Env): Course => chooseCourse(openInstallation(env));

/** Nothing listens here: a command that was given no server must not find the one of this container. */
const NO_SERVER = 'http://127.0.0.1:8599';
// HOME is needed where the user of the container has no entry in its list of users, as on GitHub.
const settingsOf = (env: Env) =>
    ({ PATH: process.env.PATH, HOME: process.env.HOME, LECTURE_SERVER: NO_SERVER, ...env }) as NodeJS.ProcessEnv;

/** The command as a person runs it, with nothing of this container's settings but the courses the environment names. */
export const lecture = (env: Env, ...args: string[]) =>
    spawnSync('node', [join(ROOT, 'engine/cli.ts'), ...args], { env: settingsOf(env), encoding: 'utf8' });

/** Runs a program while this one goes on, and with it the server of a test that the program asks. */
export async function run(env: Env, program: string, ...args: string[]) {
    const child = spawn(program, args, { env: settingsOf(env), stdio: ['ignore', 'pipe', 'pipe'] });
    const ended = new Promise<number | null>((done) => child.once('close', done));
    const [stdout, stderr, status] = await Promise.all([text(child.stdout), text(child.stderr), ended]);
    return { status, stdout, stderr };
}

/** How a test has an installation served: as a viewer has it, when nothing is said. */
export type Serving = {
    front?: MakeFront;
    /** Nothing but the API. */
    bare?: boolean;
    port?: number;
};

/** The page of an installation on this computer, on a free port unless one is given. */
export async function serve(env: Env, { front = createBuiltFront, bare, port }: Serving = {}) {
    const server = await createPageServer(openInstallation(env), bare ? undefined : front);
    await new Promise<void>((done) => server.listen(port ?? 0, '127.0.0.1', done));
    return { server, port: (server.address() as AddressInfo).port };
}

/** Makes a lesson and gives it to the viewer, without speaking it: with the voice that lies beside it, if one does. */
export async function publish(c: Course, id: string) {
    const { film, version } = await buildLesson(c, id, { silent: true });
    return { ...film, version };
}

/** Silence of so many seconds as a sound file: 16-bit mono at 24 kHz, as the voice writes it. */
export function silence(seconds: number): Buffer {
    const data = Buffer.alloc(Math.round(seconds * 24000) * 2);
    const head = Buffer.alloc(44);
    head.write('RIFF', 0);
    head.writeUInt32LE(36 + data.length, 4);
    head.write('WAVEfmt ', 8);
    for (const [at, bytes, value] of [
        [16, 4, 16],
        [20, 2, 1],
        [22, 2, 1],
        [24, 4, 24000],
        [28, 4, 48000],
        [32, 2, 2],
        [34, 2, 16],
    ])
        head.writeUIntLE(value, at, bytes);
    head.write('data', 36);
    head.writeUInt32LE(data.length, 40);
    return Buffer.concat([head, data]);
}

/** Puts a narration of silence beside a lesson, so many seconds to a segment: the film made next is spoken with it. */
export function voiced(dir: string, id: string, each: number): number {
    const { segments } = JSON.parse(readFileSync(join(dir, 'lessons', `${id}.json`), 'utf8'));
    const times = segments.map((segment: any, index: number) => ({
        start: index * each,
        voice: index * each + 0.1,
        spoken: each / 2,
        end: (index + 1) * each,
        hash: narrationHash(segment),
    }));
    mkdirSync(join(dir, 'drafts', id), { recursive: true });
    writeFileSync(
        join(dir, 'drafts', id, 'timeline.json'),
        JSON.stringify({ voice: 'am_michael', total: segments.length * each, segments: times }),
    );
    writeFileSync(join(dir, 'drafts', id, 'narration.wav'), silence(segments.length * each));
    return segments.length * each;
}
