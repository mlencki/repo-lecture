import { readFileSync } from 'node:fs';
import type { Plan } from '../../../shared/course/documents.ts';
import type { QueuedRequest } from '../../../shared/course/requests.ts';
import type { LessonState } from '../../../shared/course/state.ts';
import { findStaleExcerpts } from '../../lesson/freshness.ts';
import { type FilmSummary, readFilmSummary } from '../../lesson/published-film.ts';
import { publishedVersion, watchableVersions } from '../../lesson/versions.ts';
import type { Course } from '../course.ts';
import { findCurrentWork } from './current-work.ts';

type PlaceInPlan = Pick<LessonState, 'id' | 'title' | 'module' | 'skipped' | 'planned'>;

export function listLessons(course: Course, plan: Plan | null | undefined, written: string[]): PlaceInPlan[] {
    const planned = (plan?.modules ?? []).flatMap(({ id: module, depth, lessons }) =>
        lessons.map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            module,
            skipped: depth === 'skip',
            planned: lesson,
        })),
    );
    const unplanned = written
        .filter((id) => !planned.some((lesson) => lesson.id === id))
        .map((id) => ({ id, title: readLessonTitle(course, id), module: '', skipped: false }));
    return [...planned, ...unplanned];
}

export function readLessonState(
    course: Course,
    lesson: PlaceInPlan,
    { queue, watched }: { queue: QueuedRequest[]; watched?: string },
): LessonState {
    const { id, planned } = lesson;
    const summary = readFilmSummary(course, id);
    const film = summary?.unreadable ? null : summary;
    const made = summary ? publishedVersion(course, id)?.madeAtMs : undefined;
    const changed = film ? findStaleExcerpts(course, id) : [];
    return {
        ...lesson,
        watch: whatToWatch(summary, changed),
        work: findCurrentWork(queue, ({ kind, lesson: about }) => kind === 'write-lesson' && about === id, made),
        changed,
        versions: watchableVersions(course, id),
        made,
        silent: film ? !film.narrated : false,
        minutes: film ? film.seconds / 60 : planned?.minutes,
        watched,
    };
}

function whatToWatch(film: FilmSummary | null, changed: string[]): LessonState['watch'] {
    if (!film) return 'nothing';
    if (film.unreadable) return film.unreadable;
    return changed.length ? 'changed' : 'ready';
}

function readLessonTitle(course: Course, id: string): string {
    try {
        return String(JSON.parse(readFileSync(course.lessonFile(id), 'utf8')).title ?? id);
    } catch {
        return id;
    }
}
