import { rmSync } from 'node:fs';
import { isOpen, RETIRED_KINDS } from '../../shared/course/requests.ts';
import { reasonOf } from '../../shared/refused.ts';
import { withCourseLock } from '../files/lock.ts';
import { lessonIds } from '../lesson/read-lessons.ts';
import { publishedVersion, publishFilmWithoutVersion } from '../lesson/versions.ts';
import type { Course } from './course.ts';
import type { Installation } from './installation.ts';
import { addMissingLessons } from './queue/add.ts';
import { readRequests, requestFile } from './queue/request-files.ts';

export function upgradeCourse(installation: Installation, id: string): void {
    try {
        // Nothing here reads the repository, which may have moved.
        const course = installation.openToWatch(id);
        const lessons = lessonIds(course);
        for (const lesson of lessons) publishFilmOrSayWhy(course, lesson);
        const madeLessons = lessons.filter((lesson) => publishedVersion(course, lesson));
        splitBulkRequests(course, madeLessons);
    } catch (error) {
        console.error(`the course ${id} could not be brought up to date: ${reasonOf(error)}`);
    }
}

/** One film that is damaged keeps no other from its version. */
function publishFilmOrSayWhy(course: Course, lesson: string): void {
    try {
        publishFilmWithoutVersion(course, lesson);
    } catch (error) {
        console.error(`the film of ${lesson} in ${course.id} could not be brought up to date: ${reasonOf(error)}`);
    }
}

export function splitBulkRequests(course: Course, madeLessons: string[]): void {
    withCourseLock(course.dir, () => {
        const bulk = readRequests(course).filter(
            (request) => isOpen(request) && (RETIRED_KINDS as readonly string[]).includes(request.kind),
        );
        for (const { id, state, module } of bulk) {
            addMissingLessons(course, madeLessons, module);
            rmSync(requestFile(course, state, id));
        }
    });
}
