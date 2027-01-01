// The gate stands before everything: only this computer may ask, and no page of another site.
import { createServer, type Server } from 'node:http';
import { getRequestListener } from '@hono/node-server';
import type { Installation } from '../course/installation.ts';
import { upgradeCourse } from '../course/upgrade.ts';
import { createApi } from './api.ts';
import { describeProblem, statusOf } from './errors.ts';
import type { MakeFront } from './front.ts';
import { isFromThisComputer } from './gate.ts';
import { pageHeaders } from './page-headers.ts';
import { send } from './send.ts';

export async function createPageServer(installation: Installation, makeFront?: MakeFront): Promise<Server> {
    for (const id of installation.ids()) upgradeCourse(installation, id);
    const server = createServer();
    const front = await makeFront?.(server);
    const answerApi = getRequestListener(createApi(installation).fetch);
    const headers = pageHeaders(front);
    server.on('request', async (request, response) => {
        try {
            response.setHeaders(headers);
            if (!isFromThisComputer(request)) return send(response, 403, { error: 'only from this computer' });
            const url = new URL(request.url ?? '/', 'http://localhost');
            if (url.pathname.startsWith('/api/')) {
                // Throws for an address that cannot be read, which Hono would take as it stands.
                decodeURIComponent(url.pathname);
                request.url = `${url.pathname}${url.search}`;
                return void (await answerApi(request, response));
            }
            if (await front?.answer(request, response, url)) return;
            send(response, 404, { error: 'not found' });
        } catch (error) {
            if (response.headersSent) response.destroy();
            else send(response, statusOf(error), describeProblem(error));
        }
    });
    return server;
}
