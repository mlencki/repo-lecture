import { Fragment } from 'react';
import type { SceneProps } from '../index.ts';
import { useArrowHead } from '../parts/Arrow.tsx';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, dimmed } from '../parts/motion.ts';
import { pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { heightOfText, sizeWithin } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './journey.css';

const SIZES = {
    stop: { size: 26, line: 34, weight: 600 },
    note: { size: 22, line: 28 },
    name: { size: 23, line: 28, mono: true },
    value: { size: 25, line: 32, mono: true },
    width: 410,
    sides: 24,
    above: 10,
    ends: 4,
    before: 16,
} satisfies Sizes;
const ARROW = 40;
const BORDER = 1;
const INSIDE = SIZES.width - 2 * (SIZES.sides + BORDER);
const FIELD = SIZES.above + 2 * SIZES.ends + SIZES.name.line + SIZES.value.line;

const heightOf = ({ name, note, fields }: SceneOf<'journey'>['stops'][number]) =>
    2 * (SIZES.sides + BORDER) +
    heightOfText(name, INSIDE, SIZES.stop) +
    heightOfText(note, INSIDE, SIZES.note) +
    fields.length * FIELD;

export function Scene({ scene, segment, before, time }: SceneProps<'journey'>) {
    const arrow = useArrowHead();
    const move = arrive(segment, time);
    const count = scene.stops.length;
    const { drawn, stood } = pointing({ scene, segment, before, time }, count);
    const needed = count * SIZES.width + (count - 1) * ARROW;
    const height = Math.max(...scene.stops.map(heightOf));
    const room = roomFor(SIZES, (width) => (width < needed ? Infinity : height));
    /** Whether a stop is there with the record at a place: without a place all of them are. */
    const there = (number: number, place: number | undefined) => Number(place === undefined || number <= place);
    return (
        <Enlarged room={room} className="journey">
            <div className="stops">
                {scene.stops.map((stop, index) => {
                    const number = index + 1;
                    const { come, strength, lit } = drawn(index);
                    // Without a place the stops come in turn with the voice; with one, those up to it are there.
                    const on =
                        scene.at === undefined && !stood
                            ? come.opacity
                            : between(there(number, stood ? stood.at : scene.at), there(number, scene.at), move);
                    // A stop that does not name a field has not changed it: the field is held against the last stop that did.
                    const earlier = (name: string) =>
                        scene.stops
                            .slice(0, index)
                            .findLast(({ fields }) => fields.some((field) => field.name === name));
                    return (
                        <Fragment key={index}>
                            {index > 0 && (
                                <svg
                                    className="arrow"
                                    width="40"
                                    height="20"
                                    aria-hidden="true"
                                    style={{ opacity: on }}
                                >
                                    {/* One head serves every arrow of the journey: the first arrow holds it. */}
                                    {index === 1 && arrow.head}
                                    <line x1="4" x2="35" y1="10" y2="10" markerEnd={arrow.end} />
                                </svg>
                            )}
                            <div className="stop box" data-current={lit} style={{ opacity: on }}>
                                <div className="record" style={{ opacity: dimmed(0.6, strength) }}>
                                    <h3>{stop.name}</h3>
                                    {stop.note && <div className="note">{stop.note}</div>}
                                    {stop.fields.map((field) => (
                                        <div
                                            className="field"
                                            key={field.name}
                                            data-changed={
                                                index > 0 &&
                                                !earlier(field.name)?.fields.some(
                                                    (each) => each.name === field.name && each.value === field.value,
                                                )
                                            }
                                        >
                                            <div className="name">{field.name}</div>
                                            <div
                                                className="value"
                                                style={{
                                                    fontSize: sizeWithin(
                                                        INSIDE - SIZES.before,
                                                        field.value,
                                                        SIZES.value,
                                                    ),
                                                }}
                                            >
                                                {field.value}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </Fragment>
                    );
                })}
            </div>
        </Enlarged>
    );
}
