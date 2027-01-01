import { easeLinear } from 'd3-ease';
import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, progress } from '../parts/motion.ts';
import { emphasis, pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { rowsOf, widest, widthOf } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './boundary.css';

const SIZES = {
    zone: { size: 29, line: 40, weight: 600 },
    note: { size: 24, line: 30 },
    way: { size: 24, line: 38, weight: 600 },
    stop: { size: 23, line: 28 },
    gate: { size: 21, line: 26, weight: 600 },
} satisfies Sizes;
const HEAD = 100;
const CHIP = 84;
const WAY = { most: 210, least: 150 };

/** The height at a width: infinite where a word is cut or a stop has no room for its label. */
function heightIn({ zones, ways }: SceneOf<'boundary'>, width: number): number {
    const zone = width / zones.length;
    const stops = ways.flatMap((way) => way.stops);
    const isCut =
        widest(
            zones.map(({ name }) => name),
            SIZES.zone,
        ) >
            zone - 16 ||
        zones.some(({ note = '' }) => rowsOf(note, zone - 16, SIZES.note) > 1) ||
        stops.some(({ label, gate }) => {
            const beside = gate ? widthOf(gate, SIZES.gate) + 36 : 0;
            const room = zone - 92 - beside;
            return rowsOf(label, room, SIZES.stop) > 2 || widest(label.split(' '), SIZES.stop) > room;
        });
    return isCut ? Infinity : HEAD + ways.length * WAY.least;
}

/** Zones side by side and the ways that lead inward through them; a stop may have a gate. */
export function Scene({ scene, segment, before, time }: SceneProps<'boundary'>) {
    const { zones, ways } = scene;
    const { drawn, stood } = pointing({ scene, segment, before, time }, ways.length);
    const room = roomFor(SIZES, (width) => heightIn(scene, width));
    const wide = room.width / zones.length;
    const high = Math.min(WAY.most, (room.height - HEAD) / ways.length);
    const top = HEAD + (room.height - HEAD - high * ways.length) / 2;
    return (
        <Enlarged room={room} className="boundary">
            {zones.map(({ name, note }, index) => (
                <div key={index} className="zone" style={{ left: index * wide, width: wide }}>
                    <b>{name}</b>
                    {note && <small>{note}</small>}
                </div>
            ))}
            {ways.map(({ name, stops }, index) => {
                const pointed = drawn(index);
                const from = scene.at === undefined ? moment(segment, index / ways.length) : segment.start;
                const come = stood
                    ? 1
                    : progress(
                          time,
                          from,
                          from + (segment.spoken * 0.8) / (scene.at === undefined ? ways.length : 1),
                          easeLinear,
                      );
                const [first, last] = [(stops[0].zone - 0.5) * wide, (stops[stops.length - 1].zone - 0.5) * wide];
                const reached = first + (last - first) * come;
                return (
                    <div
                        key={index}
                        className="way"
                        data-lit={pointed.lit}
                        style={{ top: top + index * high, height: high, opacity: emphasis(pointed) }}
                    >
                        <span className="who">{name}</span>
                        <div className="line" style={{ left: first, width: reached - first, top: 48 + CHIP / 2 }} />
                        {stops.map(({ zone, label, gate }) => {
                            const middle = (zone - 0.5) * wide;
                            return (
                                <div
                                    key={zone}
                                    className="stop"
                                    data-gate={gate !== undefined}
                                    style={{
                                        left: middle - (wide - 56) / 2,
                                        width: wide - 56,
                                        top: 48,
                                        height: CHIP,
                                        opacity: reached >= middle - 1 ? 1 : 0.25,
                                    }}
                                >
                                    {gate && <span className="gate">{gate}</span>}
                                    <span>{label}</span>
                                </div>
                            );
                        })}
                    </div>
                );
            })}
        </Enlarged>
    );
}
