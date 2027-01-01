import type { SceneProps } from '../index.ts';
import { placesOf } from '../parts/cues.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { dimmed } from '../parts/motion.ts';
import { pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { columns, widest } from '../parts/text.ts';
import { measure } from './schema.ts';
import './anatomy.css';

const LINE = 150;
const SIZES = {
    piece: { size: 24, line: 34, mono: true },
    meaning: { size: 27, line: 34 },
    row: 76,
} satisfies Sizes;
/** Beside the pieces and their meanings: a number, and the room between the three. */
const BESIDE = 80;

export function Scene({ scene, segment, before, time }: SceneProps<'anatomy'>) {
    const { text, parts } = scene;
    const { drawn } = pointing({ scene, segment, before, time }, parts.length);
    const pieces = widest(
        parts.map(({ piece }) => piece),
        SIZES.piece,
    );
    const meanings = widest(
        parts.map(({ means }) => means),
        SIZES.meaning,
    );
    const columnOf = (width: number) => Math.max(pieces, width * 0.3);
    const height = LINE + parts.length * SIZES.row;
    const room = roomFor(SIZES, (width) => (width < BESIDE + columnOf(width) + meanings ? Infinity : height));
    const { size, each } = measure(text, room.width);
    const places = placesOf(
        text,
        parts.map(({ piece }) => piece),
    );
    const left = (room.width - columns(text) * each) / 2;
    return (
        <Enlarged room={room} className="anatomy">
            <div className="whole" style={{ top: room.top, height }}>
                <pre style={{ left, fontSize: size }}>{text}</pre>
                {parts.map((part, index) => {
                    const from = left + columns(text.slice(0, places[index])) * each;
                    const width = columns(part.piece) * each;
                    const { come, strength, lit } = drawn(index);
                    return (
                        <div
                            className="taken"
                            key={places[index]}
                            data-lit={lit}
                            style={{ opacity: come.opacity * dimmed(0.4, strength) }}
                        >
                            <i style={{ left: from, width }} />
                            <span className="badge" style={{ left: from + width / 2 - 16 }}>
                                {index + 1}
                            </span>
                            <div
                                className="means"
                                style={{
                                    top: LINE + index * SIZES.row,
                                    gridTemplateColumns: `32px ${columnOf(room.width)}px 1fr`,
                                    transform: come.transform,
                                }}
                            >
                                <span className="badge">{index + 1}</span>
                                <code>{part.piece}</code>
                                <span>{part.means}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </Enlarged>
    );
}
