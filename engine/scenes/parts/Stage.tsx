import type { ReactNode } from 'react';
import { type Film, type FilmSegment, sceneSegmentIndex, segmentIndexAt } from '../../shared/lesson/film.ts';
import { SCENES, type SceneProps } from '../index.ts';
import { Caption } from './Caption.tsx';
import { continued } from './continued.ts';
import { since } from './motion.ts';
import '../stage.css';
import './parts.css';

export type Replies = Record<number, unknown>;

/** The whole picture of a film at a time. `replies` and `finished` go by the number of the segment. */
export function Stage({
    film,
    time,
    replies,
    finished,
    onReply,
}: {
    film: Film;
    time: number;
    replies?: Replies;
    finished?: number[];
    onReply?(segment: number, reply: unknown, isRight?: boolean | null): void;
}) {
    const index = segmentIndexAt(film, time);
    const segment = film.segments[index];
    // A segment without a scene keeps the picture before it, drawn as of the segment that brought it: nothing comes
    // in again, and an answer is that segment's too.
    const first = sceneSegmentIndex(film, index);
    const brought = film.segments[first];
    // A new picture comes up out of nothing; the picture before, moved on, stays and moves on from there.
    const before = film.segments[first - 1] as FilmSegment | undefined;
    // The registry pairs each kind with the component for that kind; the compiler cannot follow the pairing here.
    const Scene = SCENES[brought.scene.type] as (props: SceneProps) => ReactNode;
    return (
        <div className="stage" data-stage data-segment={index + 1}>
            <div className="above">
                {brought.scene.type !== 'title' && (
                    <div className="where">
                        {film.module} · {film.title}
                    </div>
                )}
                {segment.guess && <div className="guess">a guess: inferred, not read or run</div>}
            </div>
            <div
                className="scene"
                style={{
                    opacity: continued(brought.scene, before?.scene) ? 1 : since(time, brought.start, 0.3),
                }}
            >
                <Scene
                    scene={brought.scene}
                    segment={brought}
                    before={before}
                    film={film}
                    time={time}
                    reply={replies?.[first + 1]}
                    finished={finished?.includes(first + 1)}
                    onReply={onReply && ((reply, isRight) => onReply(first + 1, reply, isRight))}
                />
            </div>
            <Caption segment={segment} time={time} />
        </div>
    );
}
