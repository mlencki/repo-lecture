import { useSyncExternalStore } from 'react';
import { motion } from '../../scenes/parts/motion.ts';
import { type Film, segmentIndexAt } from '../../shared/lesson/film.ts';

const query = matchMedia('(prefers-reduced-motion: reduce)');

const tellScenes = () => {
    motion.isReduced = query.matches;
};
tellScenes();
query.addEventListener('change', tellScenes);

function subscribe(listener: () => void): () => void {
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
}

export const useReducedMotion = (): boolean => useSyncExternalStore(subscribe, () => query.matches);

const STEP_SECONDS = 0.5;

/** The time the picture is drawn at when nothing should glide: what goes on with the voice does so in steps, a little ahead of it. */
export function steppedTime(film: Film, time: number): number {
    const { start, end } = film.segments[segmentIndexAt(film, time)];
    const steps = Math.floor((time - start) / STEP_SECONDS) + 1;
    return Math.max(time, Math.min(start + steps * STEP_SECONDS, end - 0.01));
}
