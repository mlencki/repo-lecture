import type { SceneProps } from '../index.ts';
import { useArrowHead } from '../parts/Arrow.tsx';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, since } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widthOf } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './sequence.css';

// The first and the last lane stand in from the sides, so that a message a party sends to itself has room.
const SIDE = 264;
const SIZES = {
    party: { size: 24, line: 54, weight: 500 },
    message: { size: 24, line: 32 },
    height: 56,
    width: 282,
} satisfies Sizes;
const HEAD = 64;
const ROW = 90;

const laneIn = (width: number, parties: number) => (party: number) =>
    SIDE + ((party - 1) * (width - 2 * SIDE)) / (parties - 1);

/** Whether each message has room between the two it goes between, and the boxes of the parties stand apart. */
function fits({ parties, messages }: SceneOf<'sequence'>, width: number): boolean {
    const lane = laneIn(width, parties.length);
    const roomOf = (from: number, to: number) => (from === to ? 2 * SIDE : Math.abs(lane(to) - lane(from))) - 24;
    return (
        lane(2) - lane(1) > SIZES.width + 24 &&
        messages.every(({ from, to, text }) => widthOf(text, SIZES.message) <= roomOf(from, to))
    );
}

export function Scene({ scene, segment, time }: SceneProps<'sequence'>) {
    const arrow = useArrowHead();
    const height = HEAD + scene.messages.length * ROW + 24;
    const room = roomFor(SIZES, (width) => (fits(scene, width) ? height : Infinity));
    const lane = laneIn(room.width, scene.parties.length);
    const from = (index: number) => moment(segment, index / scene.messages.length);
    return (
        <Enlarged room={room} className="sequence">
            <div className="exchange" style={{ top: room.top, height }}>
                {scene.parties.map((party, index) => (
                    <div className="party" key={index} style={{ left: lane(index + 1) }}>
                        {party}
                    </div>
                ))}
                <svg width={room.width} height={height} aria-hidden="true">
                    {arrow.head}
                    {scene.parties.map((_party, index) => (
                        <line
                            className="lane"
                            key={index}
                            x1={lane(index + 1)}
                            x2={lane(index + 1)}
                            y1={SIZES.height}
                            y2={height}
                        />
                    ))}
                    {scene.messages.map((message, index) => {
                        const y = HEAD + index * ROW + 66;
                        // The line stops short of the lane it reaches, so that the head ends on it.
                        return (
                            message.from !== message.to && (
                                <line
                                    key={index}
                                    x1={lane(message.from)}
                                    x2={lane(message.to) - Math.sign(message.to - message.from) * 2}
                                    y1={y}
                                    y2={y}
                                    strokeDasharray={message.reply ? '8 8' : undefined}
                                    markerEnd={arrow.end}
                                    style={{ opacity: since(time, from(index)) }}
                                />
                            )
                        );
                    })}
                </svg>
                {scene.messages.map((message, index) => {
                    const own = message.from === message.to;
                    return (
                        <div
                            className={own ? 'message own' : 'message'}
                            key={index}
                            style={{
                                left: (lane(message.from) + lane(message.to)) / 2,
                                top: HEAD + index * ROW + (own ? 34 : 22),
                                opacity: since(time, from(index)),
                            }}
                        >
                            {message.text}
                        </div>
                    );
                })}
            </div>
        </Enlarged>
    );
}
