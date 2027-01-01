import { type Ref, type RefObject, useSyncExternalStore } from 'react';
import type { Film } from '../../shared/lesson/film.ts';
import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { clockTime } from '../ui/times.ts';
import { Timeline } from './Timeline.tsx';
import { SPEEDS } from './use-speed.ts';

type Props = {
    ref: Ref<HTMLDivElement>;
    film: Film;
    time: number;
    isPlaying: boolean;
    isHeld: boolean;
    speed: number;
    /** What fills the screen on request. */
    player: RefObject<HTMLElement | null>;
    toggle(): void;
    moveTo(time: number): void;
    setSpeed(speed: number): void;
};

export const Controls = ({ ref, film, time, isPlaying, isHeld, speed, player, toggle, moveTo, setSpeed }: Props) => (
    <div ref={ref} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap">
        <Button
            look="icon"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            title="Space plays and pauses"
            disabled={isHeld}
            onClick={toggle}
        >
            <Icon name={isPlaying ? 'pause' : 'play'} />
        </Button>
        <Timeline film={film} time={time} moveTo={moveTo} />
        <span
            className="text-sm whitespace-nowrap text-ink-muted tabular-nums max-sm:flex-1"
            title="The arrow keys move by 5 seconds"
        >
            {clockTime(time)} / {clockTime(film.total)}
        </span>
        <select aria-label="Speed" value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
            {SPEEDS.map((each) => (
                <option key={each} value={each}>
                    {each}×
                </option>
            ))}
        </select>
        <FullScreenButton player={player} />
    </div>
);

function onFullScreenChange(listener: () => void): () => void {
    document.addEventListener('fullscreenchange', listener);
    return () => document.removeEventListener('fullscreenchange', listener);
}

function FullScreenButton({ player }: { player: Props['player'] }) {
    const isFull = useSyncExternalStore(onFullScreenChange, () => document.fullscreenElement !== null);
    const toggle = () => (isFull ? document.exitFullscreen() : player.current?.requestFullscreen());
    return (
        <Button
            look="icon"
            aria-label={isFull ? 'Leave full screen' : 'Full screen'}
            // A browser that does not allow it leaves the page as it is.
            onClick={() => toggle()?.catch(() => {})}
        >
            <Icon name="whole" />
        </Button>
    );
}
