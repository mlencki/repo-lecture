import { join } from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import { type Context, Hono, type Next } from 'hono';
import { z } from 'zod';
import { LESSON_ID } from '../../../shared/course/words.ts';
import { publishedVersion, restoreVersion, versionDir } from '../../lesson/versions.ts';
import type { CourseContext } from '../provide-course.ts';
import { VersionInput, validateAddress, validateJson } from '../validate.ts';

const lessonAddress = validateAddress(z.object({ id: z.string().regex(LESSON_ID) }));

const sendLessonFile = (name: string, type: string) => (c: Context<CourseContext>, next: Next) => {
    const { course } = c.var;
    const id = c.req.param('id') ?? '';
    const version = c.req.query('version') ?? String(publishedVersion(course, id)?.version);
    if (version !== 'draft' && !/^[1-9]\d*$/.test(version)) return next();
    const dir = version === 'draft' ? join(course.draftsDir, id) : versionDir(course, id, Number(version));
    return serveStatic<CourseContext>({
        path: join(dir, name),
        onFound(_path, found) {
            found.header('content-type', type);
            found.header('accept-ranges', 'bytes');
        },
    })(c, next);
};

export const lessonRoutes = new Hono<CourseContext>()
    .get('/:id/film', lessonAddress, sendLessonFile('film.json', 'application/json'))
    .get('/:id/voice', lessonAddress, sendLessonFile('narration.wav', 'audio/wav'))
    .post('/:id/restore', lessonAddress, validateJson(VersionInput), (c) =>
        c.json({ version: restoreVersion(c.var.course, c.req.valid('param').id, c.req.valid('json').version) }),
    );
