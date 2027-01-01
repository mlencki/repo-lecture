import { existsSync, readFileSync } from 'node:fs';
import { Lesson } from '../../../shared/lesson/schema.ts';
import { Refused } from '../../../shared/refused.ts';
import { toCurrentFormat } from '../../../shared/stored.ts';
import type { Course } from '../../course/course.ts';
import { schemaProblems } from '../../parse.ts';

type ParsedLesson =
    { text: string; lesson: Lesson; errors?: undefined } | { errors: string[]; text?: undefined; lesson?: undefined };

export function parseLesson(course: Course, id: string, givenText?: string): ParsedLesson {
    try {
        const text = givenText ?? readLessonText(course, id);
        const parsed = Lesson.safeParse(toCurrentFormat('lesson', parseJson(text)));
        return parsed.success ? { text, lesson: parsed.data } : { errors: schemaProblems(parsed.error, 'lesson') };
    } catch (error) {
        return { errors: [(error as Error).message] };
    }
}

function readLessonText(course: Course, id: string): string {
    const file = course.lessonFile(id);
    if (!existsSync(file)) throw new Refused(`there is no lesson ${id} in lessons/`);
    return readFileSync(file, 'utf8');
}

function parseJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch (error) {
        throw new Refused(`not JSON: ${(error as Error).message}`);
    }
}
