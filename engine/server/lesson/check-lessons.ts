import { checkCourse } from '../course/check.ts';
import type { Course } from '../course/course.ts';
import { checkLessonText } from './check.ts';
import { lessonIds } from './read-lessons.ts';

export type NamedCheckResult = { id: string; errors: string[]; warnings: string[]; segments?: number };

export const checkLessons = (course: Course, ids: string[]): NamedCheckResult[] =>
    ids.map((id) => {
        const { errors, warnings, lesson } = checkLessonText(course, id);
        return { id, errors, warnings, segments: lesson?.segments.length };
    });

export const checkAll = (course: Course): NamedCheckResult[] => {
    const lessons = checkLessons(course, lessonIds(course));
    return [{ id: 'course', ...checkCourse(course) }, ...lessons];
};
