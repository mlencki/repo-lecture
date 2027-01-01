import { realpathSync } from 'node:fs';
import type { Course } from '../course/course.ts';
import { gitOutput } from '../target/git.ts';
import { readTextAt } from '../target/read-file.ts';
import { listTargetFiles } from '../target/tracked-files.ts';
import { resolveVisibleFile } from '../target/visible-file.ts';

export type Target = {
    root: string;
    files: string[];
    /** Null for any other path, for what is not text and for more than 1 MB. */
    read(file: string): string | null;
    git(...args: string[]): string | null;
};

export function openTarget(course: Pick<Course, 'target'>): Target {
    const root = realpathSync(course.target);
    const paths = new Map<string, string>();
    // Git also tracks links out of the target, repositories in a folder, and files gone from the disk.
    for (const file of listTargetFiles(course.target)) {
        const { path } = resolveVisibleFile(course.target, file, { root });
        if (path) paths.set(file, path);
    }
    return {
        root,
        files: [...paths.keys()],
        read(file) {
            const path = paths.get(file);
            return path ? (readTextAt(path, file).text ?? null) : null;
        },
        git: (...args) => gitOutput(course.target, ...args),
    };
}
