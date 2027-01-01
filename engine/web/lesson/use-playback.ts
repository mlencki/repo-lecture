// How a film plays: its sound, or the clock of the page when it has none, moves the time of the stage along.
import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Film } from '../../shared/lesson/film.ts';
import { getTime, setTime } from './stage-time.ts';
import { useSpeed } from './use-speed.ts';

type Rules = {
    /** Where the lesson must stop on the way from one time to another, if anywhere: at an exercise that waits. */
    stopBetween(from: number, to: number): number | undefined;
    onEnd(): void;
};

/** What comes back as `audio` belongs on the audio element of a film with a voice. */
export function usePlayback(film: Film, { stopBetween, onEnd }: Rules) {
    const sound = useRef<HTMLAudioElement>(null);
    // Read from the sound itself, which other things than this page may start and stop: a key of a headset, the browser.
    const [isPlaying, setIsPlaying] = useState(false);
    const [isBroken, setIsBroken] = useState(false);
    const [speed, setSpeed] = useSoundSpeed(sound);

    const pause = () => {
        sound.current?.pause();
        setIsPlaying(false);
    };
    const seek = (to: number) => {
        setTime(to);
        if (sound.current) sound.current.currentTime = to;
    };
    const play = () => {
        if (!film.narrated) return setIsPlaying(true);
        // One that failed is read anew. Firefox would play it on unheard, and not say a second time that it cannot.
        if (isBroken) sound.current?.load();
        // The sound may stand elsewhere: another version was put on, or the lesson was opened at a place in it.
        seek(getTime());
        sound.current?.play().catch(() => {});
    };
    const isAtEnd = () => sound.current?.ended || getTime() >= film.total;

    /** Moves the lesson on, as far as it may go; answers whether it plays on from there. */
    const advance = useEffectEvent((to: number): boolean => {
        const stop = stopBetween(getTime(), to);
        if (stop !== undefined) {
            pause();
            seek(stop);
            return false;
        }
        setTime(Math.min(to, film.total));
        if (film.narrated || to < film.total) return true;
        setIsPlaying(false);
        onEnd();
        return false;
    });

    useEffect(() => {
        if (!isPlaying) return;
        const move = (to: number) => advance(to);
        return sound.current ? followSound(sound.current, move) : followClock(speed, move);
    }, [isPlaying, speed]);

    usePauseWhenUnseen(isPlaying && !film.narrated, pause);

    // A version of the lesson that was made again may be shorter than where the viewer was.
    useEffect(() => {
        if (getTime() > film.total) setTime(film.total);
    }, [film]);

    const audio = {
        ref: sound,
        onLoadStart: () => setIsBroken(false),
        onPlay() {
            // Started by something else while an exercise waits: the voice does not go on over it.
            if (stopBetween(getTime(), getTime()) !== undefined) sound.current?.pause();
            else setIsPlaying(true);
        },
        onPause: () => setIsPlaying(false),
        onError() {
            // Without a sound device Firefox tells of an error and plays on: to the end, with nobody having heard it.
            pause();
            setIsBroken(true);
        },
        onEnded() {
            // The sound may end a breath before the time the film counts to. An exercise holds the lesson even so.
            const stop = stopBetween(getTime(), film.total);
            setTime(stop ?? film.total);
            setIsPlaying(false);
            if (stop === undefined) onEnd();
        },
    };
    return { isPlaying, isBroken, speed, setSpeed, play, pause, seek, isAtEnd, audio };
}

/** Unseen, a page draws no frame: on its return the clock would have the lesson leap over all that time at once. */
function usePauseWhenUnseen(isUnheard: boolean, pause: () => void): void {
    const pauseUnseen = useEffectEvent(() => document.hidden && pause());
    useEffect(() => {
        if (!isUnheard) return;
        const listener = () => pauseUnseen();
        document.addEventListener('visibilitychange', listener);
        return () => document.removeEventListener('visibilitychange', listener);
    }, [isUnheard]);
}

function useSoundSpeed(sound: RefObject<HTMLAudioElement | null>) {
    const [speed, setSpeed] = useSpeed();
    useEffect(() => {
        if (!sound.current) return;
        sound.current.defaultPlaybackRate = speed;
        sound.current.playbackRate = speed;
    }, [sound, speed]);
    return [speed, setSpeed] as const;
}

/** Moves the lesson to where the sound is; answers how to end that. */
function followSound(sound: HTMLAudioElement, move: (to: number) => boolean): () => void {
    const follow = () => move(sound.currentTime);
    // A page out of sight draws no frame while its sound plays on. The sound says where it is a few times a second, seen
    // or not, so the lesson stops at an exercise then too, and not when the viewer comes back.
    sound.addEventListener('timeupdate', follow);
    const end = onEachFrame(follow);
    return () => {
        sound.removeEventListener('timeupdate', follow);
        end();
    };
}

function followClock(speed: number, move: (to: number) => boolean): () => void {
    let last = performance.now();
    return onEachFrame(() => {
        const now = performance.now();
        const seconds = (now - last) / 1000;
        last = now;
        return move(getTime() + seconds * speed);
    });
}

function onEachFrame(step: () => boolean): () => void {
    let frame = requestAnimationFrame(function tick() {
        if (step()) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
}
