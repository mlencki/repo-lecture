// Where a film asks the viewer something. Segments are numbered from 1, as the server and the stage count them.
import type { Meta } from '../../scenes/meta.ts';
import { moment } from '../../scenes/parts/motion.ts';
import { KINDS } from '../../scenes/schemas.ts';
import { type Film, type FilmSegment, sceneSegmentIndex, segmentIndexAt } from '../../shared/lesson/film.ts';

const metaOf = (segment: FilmSegment): Meta<unknown> => KINDS[segment.scene.type].meta;

/** A segment that keeps the picture of an exercise says the answer, and does not ask again. */
export const asksIn = (segment: FilmSegment): boolean => Boolean(metaOf(segment).asks) && !segment.keeps;

export function pictureAt(film: Film, time: number) {
    const index = sceneSegmentIndex(film, segmentIndexAt(film, time));
    const { opinion, skip } = metaOf(film.segments[index]);
    return { number: index + 1, isOpinion: Boolean(opinion), canBePassed: Boolean(opinion || skip) };
}

/**
 * Where a lesson played from one time to another stops: where the question ends of the first exercise on that way that
 * is not finished. An exercise waits as long as its picture stays, also while later segments keep it.
 */
export function stopBetween(film: Film, finished: number[], from: number, to: number): number | undefined {
    const first = sceneSegmentIndex(film, segmentIndexAt(film, from));
    const last = segmentIndexAt(film, to);
    for (let index = first; index <= last; index++) {
        const segment = film.segments[index];
        const questionEnd = moment(segment, 1);
        if (asksIn(segment) && !finished.includes(index + 1) && questionEnd <= to) return questionEnd;
    }
}
