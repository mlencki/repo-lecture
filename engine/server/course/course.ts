import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { LESSON_ID } from '../../shared/course/words.ts';
import { Refused } from '../../shared/refused.ts';

export type Course = {
    id: string;
    dir: string;
    name: string;
    target: string;
    targetProblem?: string;
    targetName: string;
    lessonsDir: string;
    buildDir: string;
    draftsDir: string;
    notesDir: string;
    factsDir: string;
    lessonFile(id: string): string;
};

export function loadCourse(id: string, dir: string, target: string): Course {
    if (!existsSync(join(dir, 'course.json'))) throw new Refused(`no course.json in ${dir}`);
    const lessonsDir = join(dir, 'lessons');
    return {
        id,
        dir,
        name: readCourseName(dir, id),
        target,
        targetProblem: isTargetThere(target)
            ? undefined
            : `the repository of the course ${id} is not at ${target}: mount it there in compose.override.yaml and run docker compose up -d`,
        targetName: basename(target),
        lessonsDir,
        buildDir: join(dir, 'build'),
        draftsDir: join(dir, 'drafts'),
        notesDir: join(dir, 'notes'),
        factsDir: join(dir, 'facts'),
        lessonFile(lessonId) {
            if (!LESSON_ID.test(lessonId)) throw new Refused(`${lessonId} is not the id of a lesson`);
            return join(lessonsDir, `${lessonId}.json`);
        },
    };
}

// Docker makes an empty folder for a path that does not exist, so an empty repository is a wrong path.
const isTargetThere = (target: string): boolean =>
    existsSync(target) && statSync(target).isDirectory() && readdirSync(target).length > 0;

/** The id when its file is damaged: the check of the course says what is wrong with it. */
export function readCourseName(dir: string, id: string): string {
    try {
        const { name } = JSON.parse(readFileSync(join(dir, 'course.json'), 'utf8'));
        return typeof name === 'string' && name.trim() ? name : id;
    } catch {
        return id;
    }
}
