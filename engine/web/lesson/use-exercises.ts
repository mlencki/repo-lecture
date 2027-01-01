import { useState } from 'react';
import { flushSync } from 'react-dom';
import type { Replies } from '../../scenes/parts/Stage.tsx';
import type { RATINGS } from '../../shared/course/words.ts';
import type { Film } from '../../shared/lesson/film.ts';
import { useKeepReply } from '../data/course-actions.ts';
import { asksIn, pictureAt, stopBetween } from './exercises.ts';

/** What the viewer pressed on the pictures of a film, by the number of the segment. */
export function useExercises(film: Film) {
    const { id: lesson, version = 1 } = film;
    const [replies, setReplies] = useState<Replies>({});
    const [finished, setFinished] = useState<number[]>([]);
    // What was opened on a picture that asks nothing. The lesson stands still for it.
    const [opened, setOpened] = useState<Replies>({});
    const keepReply = useKeepReply();

    /** The lesson may go on past the exercise: from here on, for the sound asks as soon as it is started. */
    const finish = (segment: number) => flushSync(() => setFinished((before) => [...before, segment]));

    /**
     * Keeps what was said so far for the scene to draw, and answers whether the exercise is finished with it. `isRight`
     * says how it was judged, and is null when there was nothing to judge. An opinion is never judged: it is finished
     * as it is said, and kept as a rating.
     */
    function answer(segment: number, reply: unknown, isRight?: boolean | null): boolean {
        setReplies({ ...replies, [segment]: reply });
        const { isOpinion } = pictureAt(film, film.segments[segment - 1].start);
        if (isOpinion) keepReply.mutate({ lesson, version, segment, rating: reply as (typeof RATINGS)[number] });
        else if (typeof isRight === 'boolean') keepReply.mutate({ lesson, version, segment, right: isRight });
        return isOpinion || isRight !== undefined;
    }

    return {
        replies: { ...replies, ...opened },
        finished,
        hasReplies: Object.keys(replies).length > 0,
        error: keepReply.error,
        stopBetween: (from: number, to: number) => stopBetween(film, finished, from, to),
        asks: (segment: number) => asksIn(film.segments[segment - 1]),
        open: (segment: number, what: unknown) => setOpened({ [segment]: what }),
        closeOpened: () => setOpened({}),
        answer,
        finish,
    };
}
