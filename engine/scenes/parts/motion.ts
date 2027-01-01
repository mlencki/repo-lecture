// A picture never moves by itself: it is drawn anew for each time, and these say how far along a movement that is.
import { easeCubicInOut, easeLinear } from 'd3-ease';
import type { FilmSegment } from '../../shared/lesson/film.ts';

/** The page says here what the viewer asked of their system: this file also runs where there is no browser to ask. */
export const motion = { isReduced: false };

/**
 * How far the movement from `from` to `to` (seconds) has come at `time`: 0 before it, 1 after it, eased between. With
 * reduced motion it is done as it begins; only what counts along with the voice, which is linear, goes on step by step.
 */
export function progress(
    time: number,
    from: number,
    to: number,
    ease: (share: number) => number = easeCubicInOut,
): number {
    if (time >= to) return 1;
    if (motion.isReduced && ease !== easeLinear) return time < from ? 0 : 1;
    if (time <= from) return 0;
    return ease((time - from) / (to - from));
}

/** How far a change has come that began at `from` and takes so many seconds: what comes in or is lit takes 0.4. */
export const since = (time: number, from: number, seconds = 0.4): number => progress(time, from, from + seconds);

/** How far what a segment brings has come: a light or a mark arrives over the first 0.4 s of its segment. */
export const arrive = (segment: FilmSegment, time: number): number => since(time, segment.start);

/** The picture of a segment is taken just after this share of the voice, when nothing is waited for after it. */
const PICTURED = 0.93;
/** As `since`, but done by the time the picture of the segment is taken, however short its voice is. */
export const withinVoice = (segment: FilmSegment, time: number, from: number, seconds = 0.4): number =>
    progress(time, from, Math.min(from + seconds, moment(segment, PICTURED)));

export const between = (from: number, to: number, move: number): number => from * (1 - move) + to * move;

/** The time at which this share (0 to 1) of the voice has been spoken. */
export const moment = (segment: FilmSegment, share: number) => segment.voice + share * segment.spoken;

export function rise(time: number, from: number): { opacity: number; transform: string } {
    const shown = since(time, from);
    return { opacity: shown, transform: `translateY(${14 * (1 - shown)}px)` };
}

/** The opacity of a thing by its strength (0 to 1): the least when another is spoken about, and whole when it is. */
export const dimmed = (least: number, strength: number): number => least + (1 - least) * strength;
