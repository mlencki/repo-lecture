import { Hono } from 'hono';
import { z } from 'zod';
import { RequestInput } from '../../../shared/course/requests.ts';
import { addRequest } from '../../course/queue/add.ts';
import { cancelBulkRequests, cancelRequest } from '../../course/queue/cancel.ts';
import { answerAgentQuestion } from '../../course/queue/work.ts';
import { askForMissingLessons } from '../../course/viewer.ts';
import type { CourseContext } from '../provide-course.ts';
import { idAddress, validateJson } from '../validate.ts';

export const queueRoutes = new Hono<CourseContext>()
    .post('/', validateJson(RequestInput), (c) => c.json(addRequest(c.var.course, c.req.valid('json'))))
    .post('/rest', (c) => c.json(askForMissingLessons(c.var.course)))
    .delete('/rest', (c) => {
        cancelBulkRequests(c.var.course);
        return c.json({});
    })
    .delete('/:id', idAddress, (c) => {
        cancelRequest(c.var.course, c.req.valid('param').id);
        return c.json({});
    })
    .post('/:id/answer', idAddress, validateJson(z.strictObject({ text: z.string() })), (c) =>
        c.json(answerAgentQuestion(c.var.course, c.req.valid('param').id, c.req.valid('json').text)),
    );
