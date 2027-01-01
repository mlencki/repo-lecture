import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import type { Course } from '../../course/course.ts';
import { restoreKeptPlan, skipModule } from '../../course/plan.ts';
import { readCourseState } from '../../course/state/course-state.ts';
import { courseFingerprint } from '../../course/state/fingerprint.ts';
import { saveProfile, switchKinds } from '../../course/viewer.ts';
import { buildExamplesFilm, describeKinds } from '../../lesson/examples.ts';
import type { CourseContext } from '../provide-course.ts';
import { VersionInput, validateJson } from '../validate.ts';

const POLL_INTERVAL_MS = 1000;

const SkippedInput = z.strictObject({ module: z.string(), skipped: z.boolean() });
const KindsInput = z.strictObject({ kinds: z.array(z.string()), on: z.boolean() });
const ProfileInput = z.strictObject({ version: z.string(), about: z.string() });

/** Undefined when the files cannot be read just now. */
function readFingerprint(course: Course): string | undefined {
    try {
        return courseFingerprint(course);
    } catch {
        return undefined;
    }
}

export const courseRoutes = new Hono<CourseContext>()
    .get('/state', (c) => c.json(readCourseState(c.var.course)))
    .get('/scenes', async (c) => c.json({ film: await buildExamplesFilm(), kinds: describeKinds() }))
    .post('/programme/restore', validateJson(VersionInput), (c) => {
        return c.json({ newest: restoreKeptPlan(c.var.course, c.req.valid('json').version) });
    })
    .put('/programme/skipped', validateJson(SkippedInput), (c) => {
        skipModule(c.var.course, c.req.valid('json'));
        return c.json({});
    })
    .put('/scenes', validateJson(KindsInput), (c) => {
        switchKinds(c.var.course, c.req.valid('json'));
        return c.json({});
    })
    .put('/profile', validateJson(ProfileInput), (c) => {
        const { version, about } = c.req.valid('json');
        return c.json({ version: saveProfile(c.var.course, version, { about }) });
    })
    .get('/events', (c) => {
        // Hono answers HEAD with this too, and nobody would ever end that stream.
        if (c.req.method === 'HEAD') throw new HTTPException(404, { message: 'not found' });
        return streamSSE(c, async (stream) => {
            let last = readFingerprint(c.var.course);
            await stream.writeSSE({ event: 'hello', data: '{}' });
            // The files are looked at, not watched: a watcher misses changes made from outside a container on some systems.
            while (!stream.aborted) {
                await stream.sleep(POLL_INTERVAL_MS);
                const now = readFingerprint(c.var.course);
                if (now === undefined) continue;
                if (now === last) {
                    await stream.write(': still here\n\n');
                } else {
                    last = now;
                    await stream.writeSSE({ event: 'changed', data: '{}' });
                }
            }
        });
    });
