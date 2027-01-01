import { Hono } from 'hono';
import { z } from 'zod';
import { DOCUMENTS, type DocumentName } from '../../../shared/course/documents.ts';
import type { RequestInput } from '../../../shared/course/requests.ts';
import { addAgentRequest, writeAgentDocument } from '../../course/agent.ts';
import { documentRevision, readDocument } from '../../course/documents.ts';
import { answerNote, readNotes } from '../../course/notes.ts';
import { requestNextStep } from '../../course/queue/add.ts';
import { recordAgentSeen, waitForRequest } from '../../course/queue/agent-presence.ts';
import { brokenRequestFiles, readRequests } from '../../course/queue/request-files.ts';
import { askViewer, claimNextRequest, closeRequest, keepAlive, reportProgress } from '../../course/queue/work.ts';
import type { CourseContext } from '../provide-course.ts';
import { validateAddress, validateJson } from '../validate.ts';

const DocumentInput = z.strictObject({ version: z.string(), value: z.unknown() });
const TicketInput = z.strictObject({ ticket: z.string() });
const TicketWithText = TicketInput.extend({ text: z.string() });
const documentAddress = validateAddress(z.object({ name: z.enum(Object.keys(DOCUMENTS) as DocumentName[]) }));

const agentQueueRoutes = new Hono<CourseContext>()
    .get('/', (c) => c.json({ requests: readRequests(c.var.course), broken: brokenRequestFiles(c.var.course) }))
    // The queue checks the rest, in words meant for an agent.
    .post('/', validateJson(z.looseObject({ kind: z.string() })), (c) =>
        c.json(addAgentRequest(c.var.course, c.req.valid('json') as RequestInput)),
    )
    .post('/begin', (c) => {
        requestNextStep(c.var.course);
        return c.json({});
    })
    .post('/wait', async (c) => c.json({ found: await waitForRequest(c.var.course, undefined, c.req.raw.signal) }))
    .post('/take', (c) => {
        recordAgentSeen(c.var.course);
        return c.json({ taken: claimNextRequest(c.var.course) });
    })
    .post('/alive', validateJson(TicketInput), (c) => {
        keepAlive(c.var.course, c.req.valid('json').ticket);
        return c.json({});
    })
    .post('/say', validateJson(TicketWithText), (c) => {
        const { ticket, text } = c.req.valid('json');
        reportProgress(c.var.course, ticket, text);
        return c.json({});
    })
    .post('/ask', validateJson(TicketWithText), (c) => {
        const { ticket, text } = c.req.valid('json');
        askViewer(c.var.course, ticket, text);
        return c.json({});
    })
    .post('/done', validateJson(TicketInput), (c) => {
        recordAgentSeen(c.var.course);
        closeRequest(c.var.course, c.req.valid('json').ticket, 'done');
        return c.json({});
    })
    .post('/fail', validateJson(TicketWithText), (c) => {
        const { ticket, text } = c.req.valid('json');
        recordAgentSeen(c.var.course);
        closeRequest(c.var.course, ticket, 'failed', text);
        return c.json({});
    });

export const agentRoutes = new Hono<CourseContext>()
    .route('/queue', agentQueueRoutes)
    .get('/notes', (c) => c.json(readNotes(c.var.course)))
    .put('/notes/answer', validateJson(z.strictObject({ note: z.string(), text: z.string() })), (c) => {
        const { note, text } = c.req.valid('json');
        return c.json(answerNote(c.var.course, note, text));
    })
    .get('/documents/:name', documentAddress, (c) => {
        const { name } = c.req.valid('param');
        return c.json({ version: documentRevision(c.var.course, name), value: readDocument(c.var.course, name) });
    })
    .put('/documents/:name', documentAddress, validateJson(DocumentInput), (c) => {
        const { version, value } = c.req.valid('json');
        return c.json({ version: writeAgentDocument(c.var.course, c.req.valid('param').name, version, value) });
    });
