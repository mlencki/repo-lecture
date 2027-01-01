import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Film } from '../../shared/lesson/film.ts';
import type { Course } from '../course/course.ts';
import { writeFileAtomically } from '../files/write.ts';
import { parseValidLesson } from './check.ts';
import { buildFilm } from './film/build-film.ts';

export async function prepareDraft(course: Course, id: string, givenText?: string): Promise<Film> {
    const film = await buildFilm(course, parseValidLesson(course, id, givenText).lesson);
    const dir = join(course.draftsDir, id);
    mkdirSync(dir, { recursive: true });
    writeFileAtomically(join(dir, 'film.json'), JSON.stringify(film));
    return film;
}
