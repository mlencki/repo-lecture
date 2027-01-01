import { Hono } from 'hono';
import type { ListedCourse } from '../../../shared/course/state.ts';
import type { Installation } from '../../course/installation.ts';
import { readCourseState } from '../../course/state/course-state.ts';
import { describeProblem } from '../errors.ts';
import { refuseUnwatchable } from '../provide-course.ts';

function listCourses(installation: Installation): ListedCourse[] {
    return installation.ids().map((id) => {
        const name = installation.nameOf(id);
        try {
            return { id, name, state: readCourseState(refuseUnwatchable(installation.openToWatch(id))) };
        } catch (error) {
            return { id, name, ...describeProblem(error) };
        }
    });
}

export const coursesRoutes = (installation: Installation) =>
    new Hono()
        .get('/', (c) => c.json(listCourses(installation)))
        .delete('/:id', (c) => {
            installation.remove(c.req.param('id'));
            return c.json({});
        });
