import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CourseState } from '../../shared/course/state.ts';
import { checkCourse } from '../course/check.ts';
import type { Course } from '../course/course.ts';
import { checkLessonText } from '../lesson/check.ts';
import { requirePublishedVersion } from '../lesson/versions.ts';
import { collectTexts, findSecrets } from '../target/secrets.ts';
import { collectShownTexts, readPublishedFilm } from './films.ts';

export function findSiteProblems(course: Course, state: CourseState): string[] {
    const secrets = findSecrets(collectTexts(state).join('\n'));
    return [
        ...checkCourse(course).errors,
        ...secrets.map((kind) => `what the course says of the code holds ${kind}`),
        ...state.lessons.flatMap(({ id }) => findLessonProblems(course, id).map((problem) => `${id}: ${problem}`)),
    ];
}

function findLessonProblems(course: Course, id: string): string[] {
    // The version that is watched is the one that goes out: the text in lessons/ may be another one by now.
    const text = readFileSync(join(requirePublishedVersion(course, id).dir, 'lesson.json'), 'utf8');
    const secrets = findSecrets(collectShownTexts(readPublishedFilm(course, id)).join('\n'));
    // A scene that was turned off since still plays in the lessons that have it.
    const { errors } = checkLessonText(course, id, { text, areAllScenesAllowed: true });
    return [...errors, ...secrets.map((kind) => `it shows ${kind}`)];
}
