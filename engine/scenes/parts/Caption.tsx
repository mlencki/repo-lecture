import type { FilmSegment } from '../../shared/lesson/film.ts';
import { since } from './motion.ts';

/** What is being said, one piece at a time, each piece until the next. */
export function Caption({ segment, time }: { segment: FilmSegment; time: number }) {
    const share = segment.spoken ? (time - segment.voice) / segment.spoken : 0;
    const index = Math.max(
        0,
        segment.captions.findLastIndex((caption) => caption.from <= share),
    );
    // Only the first fades in: with a later one the stage would be without words for a moment.
    const shown = index ? 1 : since(time, segment.start, 0.25);
    return (
        <p className="caption" style={{ opacity: shown }}>
            {segment.captions[index].text}
        </p>
    );
}
