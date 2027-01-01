import { normalize } from 'node:path/posix';
import { Refused } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { outlineRules } from './ast-grep.ts';
import { openTarget } from './open-target.ts';
import { outlineFiles, outlineWhole } from './outline.ts';

export function outlineAt(course: Course, paths: string[], isWhole = false): ReturnType<typeof outlineFiles> {
    const target = openTarget(course);
    const folders = paths.map((path) => normalize(`${path}/`));
    const files = target.files.filter((file) =>
        folders.some((folder) => folder === './' || `${file}/`.startsWith(folder)),
    );
    if (!files.length) throw new Refused(`no file of the target that can be shown is at ${paths.join(', ')}`);
    return (isWhole ? outlineWhole : outlineFiles)(target, files, outlineRules(course));
}
