import type { SceneOf } from '../schemas.ts';
import { Enlarged } from './Enlarged.tsx';
import { between, dimmed } from './motion.ts';
import { ROOM, roomFor } from './room.ts';
import type { Sizes } from './sizes.ts';
import { sizeWithin, widest } from './text.ts';
import './steps.css';

type Path = NonNullable<SceneOf<'code'>['path']>;

const COLUMN = { left: 1220, width: ROOM.width - 1220, height: ROOM.height };
const SIZES = {
    label: { size: 30, line: 38, weight: 600 },
    note: { size: 24, line: 30, mono: true },
    beside: 52,
    step: 104,
} satisfies Sizes;
const HEAD = 60;

/** The mark goes from its step in `was`, as far as `move` (0 to 1). */
export function Steps({ path, was, move }: { path: Path; was?: Path; move: number }) {
    const from = was?.at ?? path.at;
    const height = HEAD + path.steps.length * SIZES.step;
    const labels = widest(
        path.steps.map(({ label }) => label),
        SIZES.label,
    );
    const room = roomFor(SIZES, (width) => (SIZES.beside + labels > width ? Infinity : height), COLUMN);
    const noteSize = (note: string) => sizeWithin(room.width - SIZES.beside, note, SIZES.note);
    return (
        <Enlarged room={room} left={COLUMN.left} className="steps">
            <div className="way-through" style={{ top: room.top, height }}>
                <div className="heading">{path.title}</div>
                <div className="thread" style={{ top: HEAD + 19, height: (path.steps.length - 1) * SIZES.step }} />
                {path.steps.map((step, index) => {
                    const number = index + 1;
                    const strength = between(was ? Number(number === from) : 0, Number(number === path.at), move);
                    return (
                        <div
                            className="step"
                            key={index}
                            data-step={number}
                            data-current={number === path.at}
                            data-passed={number < path.at}
                            style={{ top: HEAD + index * SIZES.step }}
                        >
                            <span className="mark" />
                            <div
                                className="label"
                                style={{ opacity: dimmed(0.6, strength), fontWeight: 400 + 250 * strength }}
                            >
                                {step.label}
                            </div>
                            {step.note && (
                                <div className="note" style={{ fontSize: noteSize(step.note) }}>
                                    {step.note}
                                </div>
                            )}
                        </div>
                    );
                })}
                <div
                    className="dot"
                    style={{ top: HEAD + (between(from, path.at, move) - 1) * SIZES.step + 5, opacity: was ? 1 : move }}
                />
            </div>
        </Enlarged>
    );
}
