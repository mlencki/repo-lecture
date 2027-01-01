import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, dimmed } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { sizeWithin, widthOf } from '../parts/text.ts';
import './zoom.css';

const SIZES = {
    label: { size: 26, line: 34, weight: 600 },
    note: { size: 22, line: 26 },
    other: { size: 22, line: 42 },
    sides: 28,
    beside: 256,
} satisfies Sizes;
const HEAD = 84;
const PAD = SIZES.sides;
const SIDE = 280;
const LAST = 152;

export function Scene({ scene, segment, before, time }: SceneProps<'zoom'>) {
    const was = sameBut(scene, before?.scene, 'at')?.at ?? scene.at;
    const move = arrive(segment, time);
    const count = scene.levels.length;
    const heightOf = (index: number) => LAST + (count - 1 - index) * (HEAD + PAD);
    const inset = (index: number) => index * (2 * PAD + SIDE);
    const needed = Math.max(
        ...scene.levels.map(
            ({ label, note = '' }, index) =>
                inset(index) + 2 * PAD + Math.max(widthOf(label, SIZES.label), widthOf(note, SIZES.note)),
        ),
    );
    const room = roomFor(SIZES, (width) => (width < needed ? Infinity : heightOf(0)));
    return (
        <Enlarged room={room} className="zoom">
            {scene.levels.map((level, index) => {
                const number = index + 1;
                const on = between(Number(number <= was), Number(number <= scene.at), move);
                const focus = between(Number(number === was), Number(number === scene.at), move);
                const width = room.width - inset(index);
                return (
                    <div
                        className="level"
                        key={index}
                        data-focus={number === scene.at}
                        style={{
                            left: index * PAD,
                            top: room.top + index * HEAD,
                            width: width + (level.beside ? SIDE : 0),
                            height: heightOf(index),
                            opacity: on,
                        }}
                    >
                        <div className="part" data-last={number === count} style={{ width }}>
                            <span className="light" style={{ opacity: focus }} />
                            <div className="label" style={{ opacity: dimmed(0.65, focus) }}>
                                {level.label}
                            </div>
                            {level.note && <div className="note">{level.note}</div>}
                        </div>
                        {level.beside?.map((other, place) => (
                            <div
                                className="other"
                                key={place}
                                style={{ fontSize: sizeWithin(SIZES.beside - 34, other, SIZES.other) }}
                            >
                                {other}
                            </div>
                        ))}
                    </div>
                );
            })}
        </Enlarged>
    );
}
