import { Hint } from '../ui/Hint.tsx';
import './theatre.css';
import { type ReactNode, useRef } from 'react';
import { Stage } from '../../scenes/parts/Stage.tsx';
import type { Film } from '../../shared/lesson/film.ts';
import { useHoldReload } from '../data/reload.ts';
import { voiceAddress } from '../data/server.ts';
import { ActionError } from '../ui/ActionError.tsx';
import { Button } from '../ui/Button.tsx';
import { Controls } from './Controls.tsx';
import { asksIn, pictureAt } from './exercises.ts';
import { Frame } from './Frame.tsx';
import { steppedTime, useReducedMotion } from './reduced-motion.ts';
import { getTime, useTime } from './stage-time.ts';
import { Transcript } from './Transcript.tsx';
import { useExercises } from './use-exercises.ts';
import { usePlayback } from './use-playback.ts';
import { usePlayerKeys } from './use-player-keys.ts';
import { useRoomForStage } from './use-room-for-stage.ts';

type Props = { film: Film; poster: ReactNode; onEnd(): void };

export function FilmPlayer({ film, poster, onEnd }: Props) {
    const player = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const controls = useRef<HTMLDivElement>(null);
    const time = useTime();
    const isStepped = useReducedMotion();
    const exercises = useExercises(film);
    const playback = usePlayback(film, { stopBetween: exercises.stopBetween, onEnd });
    const { isPlaying, play, pause, seek } = playback;
    const isHeld = exercises.stopBetween(time, time) !== undefined;
    const picture = pictureAt(film, time);
    // Where the viewer is in the lesson, and what they answered, is kept nowhere else.
    useHoldReload(isPlaying || time > 0 || exercises.hasReplies);

    function moveTo(to: number) {
        exercises.closeOpened();
        seek(Math.min(film.total, Math.max(0, to)));
    }
    function toggle() {
        if (isHeld) return;
        exercises.closeOpened();
        if (isPlaying) return pause();
        if (getTime() >= film.total) seek(0);
        play();
    }
    function finish(segment: number) {
        exercises.finish(segment);
        // Asked with the last word of the lesson, there is nothing left to play: a sound that has ended would start again.
        if (playback.isAtEnd()) onEnd();
        else if (!isPlaying) play();
    }
    function reply(segment: number, what: unknown, isRight?: boolean | null) {
        if (!exercises.asks(segment)) {
            pause();
            exercises.open(segment, what);
        } else if (exercises.answer(segment, what, isRight)) finish(segment);
    }
    useRoomForStage(stage, controls);
    usePlayerKeys({ toggle, moveBy: (seconds) => moveTo(getTime() + seconds) });

    return (
        <>
            <div className="theatre flex flex-col gap-3 *:w-theatre" ref={player}>
                <div>
                    <div className="mx-auto max-w-stage" ref={stage}>
                        <Frame onClick={toggle} over={time === 0 && !isPlaying && poster}>
                            <Stage
                                film={film}
                                time={isStepped ? steppedTime(film, time) : time}
                                replies={exercises.replies}
                                finished={exercises.finished}
                                onReply={reply}
                            />
                        </Frame>
                    </div>
                </div>
                {film.segments.some(asksIn) && (
                    <YourTurn isHeld={isHeld} canBePassed={picture.canBePassed} onPass={() => finish(picture.number)} />
                )}
                <Controls
                    ref={controls}
                    film={film}
                    time={time}
                    isPlaying={isPlaying}
                    isHeld={isHeld}
                    speed={playback.speed}
                    player={player}
                    toggle={toggle}
                    moveTo={moveTo}
                    setSpeed={playback.setSpeed}
                />
                <ActionError error={exercises.error} />
                {playback.isBroken && <Hint role="alert">The voice of this lesson could not be played.</Hint>}
                {!film.narrated && (
                    <Hint>This lesson has no voice. What would be said is written under the picture.</Hint>
                )}
                {film.narrated && (
                    <audio src={voiceAddress(film.id, film.version ?? 1)} preload="auto" {...playback.audio} />
                )}
            </div>
            <Transcript film={film} time={time} moveTo={moveTo} />
        </>
    );
}

type YourTurnProps = { isHeld: boolean; canBePassed: boolean; onPass(): void };

/**
 * Its place is kept while no exercise waits, so that the picture does not change its size when one does. An exercise
 * that is passed stands as it is: what the viewer said in it so far stays on the picture.
 */
const YourTurn = ({ isHeld, canBePassed, onPass }: YourTurnProps) => (
    <p className={`flex flex-wrap items-center gap-x-4 font-bold text-accent ${isHeld ? '' : 'invisible'}`}>
        <span role="status">Your turn: answer on the picture.</span>
        <Button look="quiet" onClick={onPass}>
            {canBePassed ? 'Skip' : 'Show the answer'}
        </Button>
    </p>
);
