import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { Course } from '../course/course.ts';
import { createCache, fileFingerprint } from '../files/cache.ts';
import { readTargetText } from '../target/read-file.ts';
import { trackedListFingerprint } from '../target/visible-file.ts';
import { readFilmSummary } from './published-film.ts';
import { publishedVersion } from './versions.ts';

type Excerpt = { file: string; lines: [number, number] };

/** The lines are hashed as the file has them, not as the stage draws them: stored films hold hashes of that. */
export function createExcerptHasher(target: string): (excerpt: Excerpt) => string | null {
    const files = new Map<string, string[]>();
    return ({ file, lines: [first, last] }) => {
        const lines = files.get(file) ?? readTargetText(target, file).text?.split('\n') ?? [];
        files.set(file, lines);
        const excerpt = lines.slice(first - 1, last);
        if (excerpt.length !== last - first + 1) return null;
        return createHash('sha1').update(excerpt.join('\n')).digest('hex').slice(0, 12);
    };
}

const staleExcerptsCache = createCache<string[]>();

/** None when the target is missing: nobody can say that it changed. */
export function findStaleExcerpts(course: Course, id: string): string[] {
    if (course.targetProblem) return [];
    const cited = readFilmSummary(course, id)?.cited ?? [];
    const files = [...new Set(cited.map(({ file }) => file))];
    return staleExcerptsCache(join(course.dir, id), fingerprintFilmAndFiles(course, id, files), () => {
        const hashExcerpt = createExcerptHasher(course.target);
        return cited
            .filter((excerpt) => hashExcerpt(excerpt) !== excerpt.mark)
            .map(({ file, lines: [first, last] }) => `${file} ${first}-${last}`);
    });
}

/** The list of git counts because it decides what may be shown. */
function fingerprintFilmAndFiles(course: Course, id: string, files: string[]): string {
    const trackedList = trackedListFingerprint(course.target);
    if (!trackedList) return '';
    const film = publishedVersion(course, id);
    return [
        film?.dir,
        film?.madeAtMs,
        trackedList,
        ...files.map((file) => fileFingerprint(join(course.target, file))),
    ].join('|');
}
