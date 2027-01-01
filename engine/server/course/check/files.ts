import type { Plan } from '../../../shared/course/documents.ts';
import type { CheckResult } from '../../check-result.ts';
import { readFolder } from '../../files/read.ts';
import { lessonIds, strayLessonFiles } from '../../lesson/read-lessons.ts';
import type { Course } from '../course.ts';
import { brokenNoteFiles } from '../notes.ts';
import { brokenRequestFiles } from '../queue/request-files.ts';

export function checkFiles(course: Course, plan?: Plan | null): CheckResult {
    const lessons = readFolder('lessons', () => lessonIds(course)).items;
    return {
        errors: [
            ...findStrayFiles('lessons', 'a lesson: its name is not the id of one', () => strayLessonFiles(course)),
            ...findStrayFiles('queue', 'a request', () => brokenRequestFiles(course)),
            ...findStrayFiles('notes', 'a note', () => brokenNoteFiles(course)),
        ],
        warnings: plan ? findUnplannedLessons(plan, lessons) : [],
    };
}

function findStrayFiles(folder: string, belongs: string, listStrays: () => string[]): string[] {
    const { items, problem } = readFolder(folder, listStrays);
    return problem ? [problem] : items.map((file) => `${file} is not ${belongs}`);
}

function findUnplannedLessons({ modules }: Plan, lessons: string[]): string[] {
    const planned = modules.flatMap((module) => module.lessons.map(({ id }) => id));
    return lessons.filter((id) => !planned.includes(id)).map((id) => `the lesson ${id} is in no module of the plan`);
}
