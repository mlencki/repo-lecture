import { join } from 'node:path';
import { KINDS } from '../../scenes/schemas.ts';
import type { Film } from '../../shared/lesson/film.ts';
import type { Lesson } from '../../shared/lesson/schema.ts';
import { loadCourse } from '../course/course.ts';
import { ENGINE } from '../paths.ts';
import { buildFilm } from './film/build-film.ts';

const MADE_UP_HISTORY: Film['histories'] = {
    'src/orders': {
        from: '2025-02-10',
        to: '2025-12-18',
        whole: true,
        counts: [9, 6, 3, 1, 0, 2, 7, 4, 1, 0, 1, 2, 0, 0, 1, 3, 8, 11, 5, 2, 1, 1],
    },
};

let examplesFilm: Promise<Film> | undefined;

export function buildExamplesFilm(): Promise<Film> {
    const demo = join(ENGINE, '../examples/demo');
    examplesFilm ??= buildFilm(loadCourse('demo', demo, join(demo, 'target')), describeExamples())
        .then((film) => ({ ...film, histories: MADE_UP_HISTORY }))
        .catch((error) => {
            examplesFilm = undefined;
            throw error;
        });
    return examplesFilm;
}

/** As in a lesson, an exercise is followed by a segment that keeps it, so that its answer is seen. */
function describeExamples(): Lesson {
    const segments = Object.values(KINDS).flatMap(({ schema, meta }) => [
        { say: meta.question, scene: schema.parse(meta.example), general: true },
        ...(meta.answer ? [{ say: 'And this is the answer.', general: true }] : []),
    ]);
    return { id: '00-00-every-scene', module: 'Scenes', title: 'What each kind looks like', segments } as Lesson;
}

export const describeKinds = () =>
    Object.entries(KINDS).map(([type, { meta }]) => ({ type, group: meta.group, question: meta.question }));
