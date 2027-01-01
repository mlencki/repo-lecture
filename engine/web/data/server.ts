// How the page asks the server. A site has no server: there a file stands for each answer.
import { type ClientResponse, hc } from 'hono/client';
import type { Api } from '../../server/http/api.ts';
import { Refused, type Trouble } from '../../shared/refused.ts';
import { noteServedVersion } from './reload.ts';
import { fileOf, SITE } from './site.ts';

/** The course in the address of the page; none on the list of courses. */
export const COURSE = new URLSearchParams(location.search).get('course');

const withCourse = (path: string) =>
    COURSE ? `${path}${path.includes('?') ? '&' : '?'}course=${encodeURIComponent(COURSE)}` : path;

const send = (path: string, init?: RequestInit) => fetch(SITE ? fileOf(path) : withCourse(path), init);

export const { api } = hc<Api>('/', {
    fetch: (path: string | URL | Request, init?: RequestInit) => send(String(path), init),
});

export const eventsAddress = () => withCourse('/api/events');

export const voiceAddress = (lesson: string, version: number) =>
    SITE ? `lessons/${lesson}/narration.m4a` : withCourse(`/api/lessons/${lesson}/voice?version=${version}`);

export const askForFilm = (lesson: string, version: number | 'draft' | 'newest') =>
    send(`/api/lessons/${lesson}/film${version === 'newest' ? '' : `?version=${version}`}`) as Promise<
        ClientResponse<unknown>
    >;

export class Unreachable extends Refused {
    constructor() {
        super('repo-lecture could not be reached.');
    }
}

export class NotFound extends Refused {}

/** Reads an answer of the server. One that is an error is thrown, in words for the viewer. */
export async function answerOf<Answer>(asked: Promise<ClientResponse<Answer>>): Promise<Answer> {
    const response = await asked.catch((error) => {
        // How a browser says that nobody answered.
        throw error instanceof TypeError ? new Unreachable() : error;
    });
    noteServedVersion(response);
    if (response.ok) return response.json() as Promise<Answer>;
    throw await refusalIn(response);
}

async function refusalIn(response: ClientResponse<unknown>): Promise<Refused> {
    if (response.status === 409)
        return new Refused(
            'This was changed in the meantime. What you see now is the new one; make your change again.',
        );
    const { error, trouble } = (await response.json().catch(() => ({}))) as { error?: string; trouble?: Trouble };
    const text = error ?? `repo-lecture answered with an error (${response.status}).`;
    const refusal = response.status === 404 ? new NotFound(text) : new Refused(text);
    return Object.assign(refusal, { trouble });
}
