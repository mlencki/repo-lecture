import type { Course } from '../server/course/course.ts';
import { chooseCourse, openInstallation } from '../server/course/installation.ts';

let courseName: string | undefined;

/**
 * commander takes an option of the whole program in any place only when it also drops the `--` of `lecture git log
 * -- <file>`. Undefined when no name follows `--course`.
 */
export function takeCourseOption(argv: string[]): string[] | undefined {
    const words = [...argv];
    // After a bare `--` nothing is an option.
    const end = words.includes('--') ? words.indexOf('--') : words.length;
    const at = words.slice(0, end).findIndex((word) => word === '--course' || word.startsWith('--course='));
    if (at < 0) return words;
    const isApart = words[at] === '--course';
    const [option, next] = words.splice(at, isApart ? 2 : 1);
    courseName = isApart ? next : option.slice('--course='.length);
    return courseName && !courseName.startsWith('-') ? words : undefined;
}

export const chosenCourse = (): Course => chooseCourse(openInstallation(), courseName);
