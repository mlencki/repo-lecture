// In the container the courses lie in /app/courses, and the target of each is mounted, read only, at /repos/<its
// name>.

import { existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { NoCourse, Refused, SeveralCourses, TargetMissing } from '../../shared/refused.ts';
import { type Course, loadCourse, readCourseName } from './course.ts';

export type Installation = {
    ids(): string[];
    open(id: string): Course;
    openToWatch(id: string): Course;
    nameOf(id: string): string;
    remove(id: string): void;
};

export const singleCourse = (course: Course): Installation => ({
    ids: () => [course.id],
    open: () => course,
    openToWatch: () => course,
    nameOf: () => course.name,
    remove() {
        throw new Refused('a course is deleted among the others, not where it is shown alone');
    },
});

export function openInstallation(env: Record<string, string | undefined> = process.env): Installation {
    const courses = resolve(env.LECTURE_COURSES || '/app/courses');
    const repos = resolve(env.LECTURE_REPOS || '/repos');
    const ids = () => {
        if (!existsSync(courses)) return [];
        return readdirSync(courses)
            .filter((id) => existsSync(join(courses, id, 'course.json')))
            .sort();
    };
    const openToWatch = (id: string) => loadCourse(id, join(courses, id), join(repos, id));
    return {
        ids,
        openToWatch,
        open(id) {
            const course = openToWatch(id);
            if (course.targetProblem) throw new TargetMissing(course.targetProblem);
            return course;
        },
        nameOf: (id) => readCourseName(join(courses, id), id),
        remove(id) {
            // Only a name that was listed: another could be a path that leads out of the courses.
            if (!ids().includes(id)) throw new NoCourse(`there is no course ${id}`);
            rmSync(join(courses, id), { recursive: true });
        },
    };
}

export function chooseCourse(installation: Installation, id?: string, as: 'open' | 'openToWatch' = 'open'): Course {
    const ids = installation.ids();
    if (!ids.length) throw new NoCourse('there is no course yet');
    if (id === undefined && ids.length > 1)
        throw new SeveralCourses(`there are several courses: name one of ${ids.join(', ')}`);
    if (id !== undefined && !ids.includes(id))
        throw new NoCourse(`there is no course ${id}: there are ${ids.join(', ')}`);
    return installation[as](id ?? ids[0]);
}

/** Written by the script `start`. */
export const updateNoticeFile = (course: Course) => join(dirname(course.dir), '.update');
