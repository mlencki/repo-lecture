import type { FilmSegment } from '../../shared/lesson/film.ts';
import { sameBut } from './before.ts';
import { arrive, between, dimmed, moment, rise, since } from './motion.ts';

export type Pointed = {
    come: { opacity: number; transform: string };
    /** How strong it is drawn (0 to 1): without a place all things are, with one only the thing there. */
    strength: number;
    /** How far the light of the place lies on it (0 to 1): on none without a place. */
    light: number;
    lit: boolean;
};

/** A thing that stood on the stage before does not come in again. */
export const standing = (pointed: Pointed): Pointed => ({ ...pointed, come: { opacity: 1, transform: 'none' } });

/**
 * How each thing of a list is drawn at a time. With `at` one is named, and the light moves on from the scene before.
 * Without, they come one by one; with words to come at, each is strong while it is spoken about, and all are at the
 * end. `stood` is the scene before when it is this one, but for the place.
 */
export function pointing<Listed extends { at?: number }>(
    {
        scene,
        segment,
        before,
        time,
    }: { scene: Listed; segment: FilmSegment; before: FilmSegment | undefined; time: number },
    count: number,
) {
    const stood = sameBut(scene, before?.scene, 'at');
    const { cues } = segment;
    const drawn = (index: number): Pointed => {
        if (scene.at !== undefined || stood) {
            const [was, now] = [stood ? stood.at : scene.at, scene.at];
            const here = (place: number | undefined) => Number(place === index + 1);
            const strong = (place: number | undefined) => (place === undefined ? 1 : here(place));
            const move = arrive(segment, time);
            return {
                come: { opacity: 1, transform: 'none' },
                strength: between(strong(was), strong(now), move),
                light: between(here(stood?.at), here(now), move),
                lit: now === index + 1,
            };
        }
        const come = rise(time, moment(segment, cues?.[index] ?? index / count));
        if (!cues) return { come, strength: 1, light: 0, lit: false };
        const end = moment(segment, 1);
        const next = index + 1 < count ? moment(segment, cues[index + 1]) : end;
        // The last thing has none after it to step back for.
        const passed = index + 1 < count ? since(time, next) * (1 - since(time, end)) : 0;
        return { come, strength: 1 - passed, light: 0, lit: time >= moment(segment, cues[index]) && time < next };
    };
    return { drawn, stood };
}

/** The opacity of a thing of a list that has come in: whole while it is strong, and weak while another is spoken about. */
export const emphasis = ({ come, strength }: Pointed): number => come.opacity * dimmed(0.45, strength);
