import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Film, parseFilm } from '../../shared/lesson/film.ts';
import type { Course } from '../course/course.ts';
import { requirePublishedVersion } from '../lesson/versions.ts';
import { collectTexts } from '../target/secrets.ts';

export const readPublishedFilm = (course: Course, id: string): Film =>
    parseFilm(JSON.parse(readFileSync(join(requirePublishedVersion(course, id).dir, 'film.json'), 'utf8')));

/** Code is given by line: in the film a line lies in pieces, and a secret may be cut in two by them. */
export function collectShownTexts({ code, pictures = {}, ...film }: Film): string[] {
    const drawn = [
        ...Object.values(code).map(({ lines }) => lines),
        ...film.segments.map(({ written = [] }) => written),
    ];
    return [
        ...drawn.flat().map((line) => line.map(({ text }) => text).join('')),
        ...Object.values(pictures).map(({ data }) => Buffer.from(data.replace(/^.*,/, ''), 'base64').toString('utf8')),
        ...collectTexts(film),
    ];
}
