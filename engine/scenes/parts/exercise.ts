import type { CSSProperties } from 'react';
import type { SceneProps } from '../index.ts';
import { moment, rise, since } from './motion.ts';

type Asked = Pick<SceneProps, 'segment' | 'time' | 'finished' | 'onReply'>;

/** Not seen, and not found by a search of the page or by a reader of the screen either. */
const HIDDEN: CSSProperties = { opacity: 0, visibility: 'hidden' };

/** It is answered when the voice that asks has ended: on the page the player says so, and a video does it by itself. */
export function answering({ segment, time, finished, onReply }: Asked) {
    const from = moment(segment, 1);
    const played = { shown: since(time, from), after: time < from + 0.3 ? HIDDEN : rise(time, from + 0.3) };
    const asked = onReply ? { shown: 0, after: HIDDEN } : played;
    const { shown, after }: { shown: number; after: CSSProperties } = finished ? { shown: 1, after: {} } : asked;
    return {
        /** On the page and not finished yet: there are things to press, and nothing is given away. */
        open: !!onReply && !finished,
        /** How far the answer is shown, 0 to 1. Asked by a viewer it is there at once; in a video it comes over a moment. */
        shown,
        after,
        from,
    };
}
