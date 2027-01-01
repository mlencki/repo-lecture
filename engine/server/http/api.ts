import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { createMiddleware } from 'hono/factory';
import { Refused } from '../../shared/refused.ts';
import type { Installation } from '../course/installation.ts';
import { describeProblem, statusOf } from './errors.ts';
import { provideCourse } from './provide-course.ts';
import { agentRoutes } from './routes/agent.ts';
import { courseRoutes } from './routes/course.ts';
import { coursesRoutes } from './routes/courses.ts';
import { lessonRoutes } from './routes/lessons.ts';
import { noteRoutes } from './routes/notes.ts';
import { progressRoutes } from './routes/progress.ts';
import { queueRoutes } from './routes/queue.ts';

const LARGEST_BODY_MEGABYTES = 1;

const smallBody = bodyLimit({
    maxSize: LARGEST_BODY_MEGABYTES * 1024 * 1024,
    onError(c) {
        // The rest is read and dropped. Left where it is, it stands before the next request on the same connection, which
        // @hono/node-server then ends.
        const { body } = c.req.raw;
        if (body && !body.locked) void body.pipeTo(new WritableStream());
        throw new Refused(`the body is too large: ${LARGEST_BODY_MEGABYTES} MB at most`);
    },
});

const notStored = createMiddleware(async (c, next) => {
    await next();
    c.header('cache-control', 'no-store');
});

export const createApi = (installation: Installation) =>
    new Hono()
        .basePath('/api')
        .use(notStored)
        .use(smallBody)
        .route('/courses', coursesRoutes(installation))
        .use(provideCourse(installation))
        .route('/', courseRoutes)
        .route('/', progressRoutes)
        .route('/queue', queueRoutes)
        .route('/notes', noteRoutes)
        .route('/lessons', lessonRoutes)
        .route('/agent', agentRoutes)
        .notFound((c) => c.json({ error: 'not found' }, 404))
        .onError((error, c) => c.json(describeProblem(error), statusOf(error)));

export type Api = ReturnType<typeof createApi>;
