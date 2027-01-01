import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFilm } from '../../shared/lesson/film.ts';
import { MadeByNewerTool } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { createCache } from '../files/cache.ts';
import { publishedVersion } from './versions.ts';

type ReadableFilm = {
    narrated: boolean;
    seconds: number;
    cited: { file: string; lines: [number, number]; mark: string }[];
    unreadable?: undefined;
};

type UnreadableFilm = { unreadable: 'newer' | 'broken'; cited: [] };

export type FilmSummary = ReadableFilm | UnreadableFilm;

const filmSummaryCache = createCache<FilmSummary>();

export function readFilmSummary(course: Course, id: string): FilmSummary | null {
    const now = publishedVersion(course, id);
    if (!now) return null;
    return filmSummaryCache(join(course.dir, id), `${now.dir}:${now.madeAtMs}`, () => {
        try {
            const { narrated, total, cited } = parseFilm(JSON.parse(readFileSync(join(now.dir, 'film.json'), 'utf8')));
            return { narrated, seconds: total, cited };
        } catch (error) {
            return { unreadable: error instanceof MadeByNewerTool ? 'newer' : 'broken', cited: [] };
        }
    });
}
