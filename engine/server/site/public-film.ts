import type { Film, FilmSegment } from '../../shared/lesson/film.ts';

/** Every field is named: a new one stays private until it is put here. */
export const selectPublicFilm = (film: Film): Film => ({
    id: film.id,
    module: film.module,
    title: film.title,
    target: film.target,
    total: film.total,
    fps: film.fps,
    narrated: film.narrated,
    version: film.version,
    segments: film.segments.map(publicSegment),
    code: film.code,
    shapes: film.shapes,
    uses: film.uses,
    pictures: film.pictures,
    histories: film.histories,
    maps: film.maps,
    earlier: film.earlier,
    // It serves to tell when a film is stale, and names files that no picture shows.
    cited: [],
});

const publicSegment = (segment: FilmSegment): FilmSegment => ({
    start: segment.start,
    voice: segment.voice,
    spoken: segment.spoken,
    end: segment.end,
    scene: segment.scene,
    captions: segment.captions,
    guess: segment.guess,
    keeps: segment.keeps,
    cues: segment.cues,
    written: segment.written,
});
