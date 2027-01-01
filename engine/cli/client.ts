import { type ClientResponse, hc } from 'hono/client';
import { onHost } from '../server/host.ts';
import type { Api } from '../server/http/api.ts';
import { Refused } from '../shared/refused.ts';
import { chosenCourse } from './course.ts';

/** Set where the server listens elsewhere than in the container. */
const SERVER_URL = process.env.LECTURE_SERVER || 'http://127.0.0.1:8600';

export function agentApi() {
    const course = encodeURIComponent(chosenCourse().id);
    return hc<Api>(SERVER_URL, {
        // The gate refuses a write that does not say where it is from; no page can set this header.
        headers: { 'sec-fetch-site': 'none' },
        fetch: (address: string | URL | Request, init?: RequestInit) => fetch(`${address}?course=${course}`, init),
    }).api.agent;
}

const LOOK_FIRST = 'What you asked for may have been done: look before you do it again';

const isRefusedConnection = (error: unknown): boolean =>
    error instanceof Error && (error.cause as NodeJS.ErrnoException | undefined)?.code === 'ECONNREFUSED';

export async function readAnswer<Answer>(answering: Promise<ClientResponse<Answer>>): Promise<Answer> {
    const response = await answering.catch((error) => {
        throw new Refused(
            isRefusedConnection(error)
                ? `the page of repo-lecture does not answer, and this needs it: run ${onHost('start')} first`
                : `the connection to the page of repo-lecture was lost. ${LOOK_FIRST}`,
        );
    });
    const answer = await response.json().catch(() => {
        throw new Refused(`the answer of the page of repo-lecture cannot be read. ${LOOK_FIRST}`);
    });
    if (!response.ok) throw new Refused((answer as { error: string }).error);
    return answer as Answer;
}
