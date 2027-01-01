// The frame contract. The time of the film lives in one place; everything on the stage is drawn from it. Live, the
// player moves it along with the narration. A test, the stills and the video export set it from outside and get the
// finished picture of that moment back.
import { useEffect, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import type { Film } from '../../shared/lesson/film.ts';

declare global {
    interface Window {
        /** Draws the film at this time; resolves when the picture is complete. */
        __setTime: (time: number) => Promise<void>;
        /** The film on the stage, once it is loaded and drawn. */
        __film?: Film;
    }
}

let now = 0;
const listeners = new Set<() => void>();

export const getTime = () => now;

export function setTime(time: number): void {
    now = time;
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export const useTime = () => useSyncExternalStore(subscribe, getTime);

export function useShownFilm(film: Film | undefined): void {
    useEffect(() => {
        window.__film = film;
    }, [film]);
}

window.__setTime = async (time) => {
    flushSync(() => setTime(time));
    // The picture is complete only in its own fonts; they are few, so all are asked for, used yet or not.
    await Promise.all([...document.fonts].map((face) => face.load()));
    // A picture of the target is drawn when the browser has read it. One it cannot read is left as the browser shows it.
    await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
};
