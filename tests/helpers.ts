// What the tests of Vitest share: installations that go when the test that made them ends, and the server asked by hand.
import { mkdirSync, readFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { onTestFinished } from 'vitest';
import type { Course } from '../engine/server/course/course.ts';
import { prepareReview, recordReviewerAnswer } from '../engine/server/lesson/review.ts';
import type { Fault } from '../engine/shared/lesson/verdicts.ts';
import { addDemo, type Env, emptyFolder, envOf, ROOT, run, type Serving, serve } from './installation.ts';

export { course, type Env, lecture, publish, ROOT, run, silence, voiced } from './installation.ts';

/** An empty folder, removed when the test ends; `until` hands the removal to another hook, such as afterAll. */
export function scratch(name = 'scratch', until: (remove: () => void) => void = onTestFinished): string {
    const { dir, remove } = emptyFolder(name);
    until(remove);
    return dir;
}

/** An installation with the demo under each of the names: every course in `courses`, its repository beside it in `repos`. */
export function installed(names: string[], until?: (remove: () => void) => void): { root: string; env: Env } {
    const root = scratch('installed', until);
    mkdirSync(join(root, 'courses'));
    for (const name of names) addDemo(root, name);
    return { root, env: envOf(root) };
}

/** An installation with one copy of the demo. */
export function copyDemo(
    name = 'demo',
    until?: (remove: () => void) => void,
): { dir: string; target: string; env: Env } {
    const { root, env } = installed([name], until);
    return { dir: join(root, 'courses', name), target: join(root, 'repos', name), env };
}

/** What the check of every course here says: a test changes the repository, so it is not read only as a mounted one is. */
export const WRITABLE = 'the target can be written from the container: mount it with :ro in compose.override.yaml';

/** The page of the courses an environment names (a copy of the demo, when none is given) on a free port, asked with the path and the headers exactly as given. */
export async function served(options: Serving = {}, env = copyDemo().env) {
    const { server, port } = await serve(env, options);
    onTestFinished(() => void server.close());
    const get = (path: string, headers: Record<string, string> = {}) =>
        new Promise<{ status: number; body: string; type: string; headers: Record<string, unknown> }>(
            (done, failed) => {
                const call = request(
                    { host: '127.0.0.1', port, path, headers: { host: `localhost:${port}`, ...headers } },
                    (response) => {
                        let body = '';
                        response.on('data', (chunk) => (body += chunk));
                        response.on('end', () =>
                            done({
                                status: response.statusCode ?? 0,
                                body,
                                type: String(response.headers['content-type']),
                                headers: response.headers,
                            }),
                        );
                    },
                );
                call.on('error', failed);
                call.end();
            },
        );
    /** Sends a value as JSON, as the page does; the answer comes back read. */
    const put = (
        method: 'PUT' | 'POST' | 'DELETE',
        path: string,
        value: unknown,
        headers: Record<string, string> = {},
    ) =>
        new Promise<{ status: number; body: any }>((done, failed) => {
            const text = typeof value === 'string' ? value : JSON.stringify(value);
            const usual = {
                host: `localhost:${port}`,
                'sec-fetch-site': 'same-origin',
                'content-type': 'application/json',
                'content-length': String(Buffer.byteLength(text)),
            };
            const call = request(
                { host: '127.0.0.1', port, path, method, headers: { ...usual, ...headers } },
                (response) => {
                    let body = '';
                    response.on('data', (chunk) => (body += chunk));
                    response.on('end', () =>
                        done({ status: response.statusCode ?? 0, body: body ? JSON.parse(body) : null }),
                    );
                },
            );
            call.on('error', failed);
            call.end(text);
        });
    return { get, put, port };
}

/** Serves an installation as the container does, and gives the environment in which a command finds that server. */
export async function withServer(env: Env): Promise<Env> {
    const { port } = await served({ bare: true }, env);
    return { ...env, LECTURE_SERVER: `http://127.0.0.1:${port}` };
}

/** The command of an agent, for an installation whose page runs. */
export async function agentOf(env: Env) {
    const settings = await withServer(env);
    return (...args: string[]) => run(settings, 'node', join(ROOT, 'engine/cli.ts'), ...args);
}

/** What the tool writes down for whoever reads a lesson against the code. */
export const textForReader = (c: Course, id: string): string => readFileSync(prepareReview(c, id).file, 'utf8');

/** Answers as a reviewer who found these faults and answered "yes" for all else but `other`; `meanwhile` happens before the answer is given. */
export function answered(
    c: Course,
    id: string,
    faults: Fault[] = [],
    other: Record<number, object> = {},
    meanwhile = () => {},
): void {
    const [, of] = /--of (\w+) /.exec(textForReader(c, id)) ?? [];
    const { segments } = JSON.parse(readFileSync(c.lessonFile(id), 'utf8'));
    meanwhile();
    const answers = segments.map((_: unknown, index: number) => ({
        n: index + 1,
        say_true: 'yes',
        picture_true: 'yes',
        cited: 'yes',
        ...other[index + 1],
    }));
    recordReviewerAnswer(c, id, of, { segments: answers, faults });
}
