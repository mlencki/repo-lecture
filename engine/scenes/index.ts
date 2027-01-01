// A scene is a function of what it is given: the same film at the same time is always the same picture.
import type { ReactNode } from 'react';
import type { Film, FilmSegment } from '../shared/lesson/film.ts';
import { SCENES as DRAWN } from './generated/scenes.ts';
import type { Scene, SceneOf } from './schemas.ts';

export type SceneProps<Kind extends Scene['type'] = Scene['type']> = {
    scene: SceneOf<Kind>;
    segment: FilmSegment;
    /** The segment before this one, for a picture that moves on from it. */
    before?: FilmSegment;
    film: Film;
    time: number;
    /** What the viewer has said in this exercise so far, whole or not: the scene draws it. */
    reply?: unknown;
    /** On the page: it was judged, had nothing to judge, or the viewer passed it with the button under the picture. */
    finished?: boolean;
    /**
     * Given on the page only; the player keeps the reply. `isRight` says how it was judged and finishes the exercise,
     * as `null` does where nothing is judged. Without it the reply only changes: a part of an answer, or what is
     * looked at afterwards.
     */
    onReply?(reply: unknown, isRight?: boolean | null): void;
};

export const SCENES: { [Kind in Scene['type']]: (props: SceneProps<Kind>) => ReactNode } = DRAWN;
