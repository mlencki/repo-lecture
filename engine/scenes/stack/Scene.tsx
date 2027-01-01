import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, dimmed } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import './stack.css';

const WIDTH = 900;
const HEAD = 46;
const SIZES = {
    name: { size: 26, line: 36, weight: 500, mono: true },
    place: { size: 23, line: 28, mono: true },
    call: 92,
} satisfies Sizes;
const GAP = 12;

export function Scene({ scene, segment, before, time }: SceneProps<'stack'>) {
    // Coming from another moment of this stack, the calls between the two depths move; otherwise the stack stands as it is.
    const was = sameBut(scene, before?.scene, 'at')?.at ?? scene.at;
    const move = arrive(segment, time);
    const depth = move < 0.5 ? was : scene.at;
    const count = scene.frames.length;
    const height = HEAD + count * (SIZES.call + GAP) - GAP;
    const room = roomFor(SIZES, (width) => (width < WIDTH ? Infinity : height));
    return (
        <Enlarged room={room} className="stack">
            <div className="calls" style={{ left: (room.width - WIDTH) / 2, top: room.top, width: WIDTH, height }}>
                {/* The heading stands on the newest call and goes up and down with it. */}
                <div className="eyebrow" style={{ top: (count - between(was, scene.at, move)) * (SIZES.call + GAP) }}>
                    Call stack · {depth} deep
                </div>
                {scene.frames.map((frame, index) => {
                    const number = index + 1;
                    const on = between(Number(number <= was), Number(number <= scene.at), move);
                    const top = between(Number(number === was), Number(number === scene.at), move);
                    return (
                        <div
                            className="call"
                            key={index}
                            data-top={number === scene.at}
                            style={{
                                top: HEAD + (count - number) * (SIZES.call + GAP),
                                opacity: on,
                                transform: `translateY(${-24 * (1 - on)}px)`,
                            }}
                        >
                            <span className="light" style={{ opacity: top }} />
                            <span className="depth">{number}</span>
                            <div className="name" style={{ opacity: dimmed(0.6, top) }}>
                                {frame.name}
                            </div>
                            {frame.place && <div className="place">{frame.place}</div>}
                        </div>
                    );
                })}
            </div>
        </Enlarged>
    );
}
