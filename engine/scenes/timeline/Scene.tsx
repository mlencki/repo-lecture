import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, dimmed } from '../parts/motion.ts';
import { pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { heightOfText, widest } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './timeline.css';

const SIZES = {
    time: { size: 24, line: 40, mono: true },
    label: { size: 28, line: 36, weight: 500 },
    note: { size: 23, line: 28 },
    sides: 16,
    above: 8,
} satisfies Sizes;
const AXIS = 76;
const WORDS = 112;

/** The height of the events at a width. A word that is wider than its event would be broken: there they have no height. */
function heightIn({ events }: SceneOf<'timeline'>, width: number): number {
    const room = width / events.length - 2 * SIZES.sides;
    const words = events.flatMap(({ label }) => label.split(' '));
    const notes = events.flatMap(({ note = '' }) => note.split(' '));
    const times = events.map(({ time }) => time);
    const isCut =
        widest(words, SIZES.label) > room || widest(notes, SIZES.note) > room || widest(times, SIZES.time) > room;
    if (isCut) return Infinity;
    const heightOf = ({ label, note }: (typeof events)[number]) =>
        heightOfText(label, room, SIZES.label) + (note ? SIZES.above + heightOfText(note, room, SIZES.note) : 0);
    return WORDS + Math.max(...events.map(heightOf));
}

export function Scene({ scene, segment, before, time }: SceneProps<'timeline'>) {
    const count = scene.events.length;
    const room = roomFor(SIZES, (width) => heightIn(scene, width));
    const each = room.width / count;
    const middle = (number: number) => (number - 0.5) * each;
    const { drawn, stood } = pointing({ scene, segment, before, time }, count);
    const was = stood?.at;
    const move = arrive(segment, time);
    return (
        <Enlarged room={room} className="timeline">
            <div
                className="axis"
                style={{ left: middle(1), width: middle(count) - middle(1), top: room.top + AXIS - 1 }}
            />
            {scene.events.map((event, index) => {
                const number = index + 1;
                const { come, strength, lit } = drawn(index);
                return (
                    <div
                        className="event"
                        key={index}
                        data-current={lit}
                        data-passed={scene.at !== undefined && number < scene.at}
                        style={{ left: index * each, width: each, top: room.top, ...come }}
                    >
                        <div className="time">{event.time}</div>
                        <span className="point" />
                        <div className="label" style={{ opacity: dimmed(0.6, strength) }}>
                            {event.label}
                        </div>
                        {event.note && <div className="note">{event.note}</div>}
                    </div>
                );
            })}
            {scene.at !== undefined && (
                <div
                    className="dot"
                    style={{
                        left: between(middle(was ?? scene.at), middle(scene.at), move) - 14,
                        top: room.top + AXIS - 14,
                        opacity: was ? 1 : move,
                    }}
                />
            )}
        </Enlarged>
    );
}
