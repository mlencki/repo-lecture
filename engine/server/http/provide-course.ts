import { createMiddleware } from 'hono/factory';
import { TargetMissing } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { chooseCourse, type Installation } from '../course/installation.ts';
import { lessonIds } from '../lesson/read-lessons.ts';
import { publishedVersion } from '../lesson/versions.ts';

export type CourseContext = { Variables: { course: Course } };

/** Without its repository a course can only be watched, so it needs a lesson. */
export function refuseUnwatchable(course: Course): Course {
    if (course.targetProblem && !lessonIds(course).some((id) => publishedVersion(course, id)))
        throw new TargetMissing(course.targetProblem);
    return course;
}

export const provideCourse = (installation: Installation) =>
    createMiddleware<CourseContext>(async (c, next) => {
        c.set('course', refuseUnwatchable(chooseCourse(installation, c.req.query('course'), 'openToWatch')));
        await next();
    });
