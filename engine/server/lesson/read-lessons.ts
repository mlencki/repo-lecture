import { existsSync, statSync } from 'node:fs';
import { LESSON_ID } from '../../shared/course/words.ts';
import { Lesson } from '../../shared/lesson/schema.ts';
import { Refused } from '../../shared/refused.ts';
import { toCurrentFormat } from '../../shared/stored.ts';
import type { Course } from '../course/course.ts';
import { fileNamesIn, readJson } from '../files/read.ts';
import { parseOrRefuse } from '../parse.ts';

export const lessonIds = (course: Course): string[] => listJsonNames(course).filter((name) => LESSON_ID.test(name));

export const strayLessonFiles = (course: Course): string[] =>
    listJsonNames(course)
        .filter((name) => !LESSON_ID.test(name))
        .map((name) => `lessons/${name}.json`);

function listJsonNames({ lessonsDir }: Course): string[] {
    if (!existsSync(lessonsDir)) return [];
    if (!statSync(lessonsDir).isDirectory())
        throw new Refused('lessons in the course cannot be read: it should be a folder');
    return fileNamesIn(lessonsDir, '.json')
        .map((name) => name.slice(0, -'.json'.length))
        .sort();
}

export function readLesson(course: Course, id: string): Lesson {
    const name = `lessons/${id}.json`;
    const stored = toCurrentFormat('lesson', readJson(course.lessonFile(id), name), `${name}: `);
    return parseOrRefuse(Lesson, stored, `${name}: `);
}
