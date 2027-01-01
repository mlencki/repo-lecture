import { easeLinear } from 'd3-ease';
import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, moment, progress } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import { widthOf } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import { endOf, LABEL, labelsOf, NAMES, SIZES } from './schema.ts';
import './lanes.css';

const HEAD = 70;
const LAST = 10;

/** Whether every label has room in its span, and none of a mark reaches the next mark. */
function fits(scene: SceneOf<'lanes'>, width: number): boolean {
    const span = width - NAMES - LAST;
    const place = (time: number) => (time / endOf(scene.lanes)) * span;
    return (
        labelsOf(scene, span).every(({ text, font, room }) => widthOf(text, font) <= room) &&
        scene.marks.every(({ time }, index) => index === 0 || place(time - scene.marks[index - 1].time) > LABEL)
    );
}

/** Lanes of time and a line of now through all of them, which the viewer can take and move until the lesson goes on. */
export function Scene({ scene, segment, before, time, reply, onReply }: SceneProps<'lanes'>) {
    const { lanes, marks, unit, at } = scene;
    const end = endOf(lanes);
    const same = sameBut(scene, before?.scene, 'at');
    // The time runs as the voice does, and is at its end a little before it: what ends there is still seen.
    // When it was given, the line of now goes there from where it stood.
    const spoken =
        at === undefined
            ? end * progress(time, segment.voice, moment(segment, 0.9), easeLinear)
            : between(same ? (same.at ?? end) : at, at, arrive(segment, time));
    const now = typeof reply === 'number' ? reply : spoken;
    const height = HEAD + lanes.length * SIZES.height;
    const room = roomFor(SIZES, (width) => (fits(scene, width) ? height + 40 : Infinity));
    const span = room.width - NAMES - LAST;
    const x = (moment: number) => NAMES + (moment / end) * span;
    return (
        <Enlarged room={room} className="lanes">
            <div className="all" style={{ top: room.top, height: height + 40 }}>
                {marks.map((mark, index) => {
                    const left = x(mark.time);
                    // After its line the label would leave the room: it stands before it, lower where it would meet
                    // the label before.
                    const turned = left + LABEL > room.width;
                    const meets = turned && index > 0 && left - x(marks[index - 1].time) < 2 * LABEL;
                    return (
                        <div
                            key={mark.time}
                            className="moment-of"
                            data-end={turned}
                            data-lower={meets}
                            style={{ left, height, opacity: mark.time <= now ? 1 : 0.35 }}
                        >
                            <span>{mark.label}</span>
                        </div>
                    );
                })}
                {lanes.map((lane, number) => (
                    <div className="lane" key={number} style={{ top: HEAD + number * SIZES.height }}>
                        <b>{lane.name}</b>
                        {lane.spans.map((part) => {
                            const running = now >= part.from && (now < part.to || (now === end && part.to === end));
                            const come = running ? 1 : 0.7;
                            return (
                                <div
                                    key={part.from}
                                    className="span"
                                    data-waits={part.waits}
                                    data-now={running}
                                    style={{
                                        left: x(part.from),
                                        width: Math.max(4, x(part.to) - x(part.from) - 4),
                                        opacity: now < part.from ? 0.35 : come,
                                    }}
                                >
                                    {part.label}
                                </div>
                            );
                        })}
                    </div>
                ))}
                <div
                    className="now"
                    style={{ left: x(now), top: HEAD - 12, height: lanes.length * SIZES.height + 12 }}
                />
                {onReply && (
                    <input
                        type="range"
                        aria-label="The time in the lanes"
                        min={0}
                        max={end}
                        step={end / 500}
                        value={now}
                        onChange={(event) => onReply(Number(event.target.value))}
                        style={{ left: NAMES - 8, top: HEAD, width: span + 16, height: lanes.length * SIZES.height }}
                    />
                )}
                {unit && (
                    <div className="ends">
                        <span style={{ left: NAMES }}>0</span>
                        <span style={{ left: x(end) }}>
                            {end} {unit}
                        </span>
                    </div>
                )}
            </div>
        </Enlarged>
    );
}
