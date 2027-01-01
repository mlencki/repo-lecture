import { Hono } from 'hono';
import { z } from 'zod';
import { LESSON_ID, RATINGS } from '../../../shared/course/words.ts';
import { recordWatched } from '../../course/progress.ts';
import { keepReply } from '../../course/viewer.ts';
import type { CourseContext } from '../provide-course.ts';
import { validateJson } from '../validate.ts';

const lessonId = z.string().regex(LESSON_ID);
const exercise = { lesson: lessonId, version: z.int().positive(), segment: z.int().min(1).max(999) };
const ReplyInput = z.union([
    z.strictObject({ ...exercise, right: z.boolean() }),
    z.strictObject({ ...exercise, rating: z.enum(RATINGS) }),
]);

export const progressRoutes = new Hono<CourseContext>()
    .put('/progress', validateJson(z.strictObject({ lesson: lessonId, watched: z.boolean() })), (c) => {
        const { lesson, watched } = c.req.valid('json');
        recordWatched(c.var.course, lesson, watched);
        return c.json({});
    })
    .put('/replies', validateJson(ReplyInput), (c) => {
        keepReply(c.var.course, c.req.valid('json'));
        return c.json({});
    });
