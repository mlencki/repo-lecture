import type { SceneProps } from '../index.ts';
import { moment, since } from '../parts/motion.ts';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { heightsOf } from './schema.ts';
import './pileup.css';

const HEAD = 90;
const FOOT = 60;
const WIDE = 150;

export function Scene({ scene, segment, before, time }: SceneProps<'pileup'>) {
    const { title, level, times } = scene;
    const { drawn, stood } = pointing({ scene, segment, before, time }, times.length);
    const heights = heightsOf(times);
    const floor = ROOM.height - FOOT;
    const block = Math.min(48, (floor - HEAD - 50) / Math.max(1, ...heights));
    const each = ROOM.width / times.length;
    return (
        <div className="pileup">
            <div className="eyebrow">{title}</div>
            {level && (
                <div className="key">
                    <span>
                        <i data-left={false} /> {level.under}
                    </span>
                    <span>
                        <i data-left={true} /> {level.over}
                    </span>
                </div>
            )}
            {times.map(({ label }, index) => {
                const pointed = drawn(index);
                const from = scene.at === undefined ? moment(segment, index / times.length) : segment.start;
                const fallen = Array.from({ length: heights[index] }, (_, number) =>
                    stood ? 1 : since(time, from + number * 0.03, 0.35),
                );
                const count = fallen.filter((share) => share > 0.5).length;
                return (
                    <div
                        key={index}
                        className="time"
                        data-lit={pointed.lit}
                        style={{ left: index * each, width: each, opacity: emphasis(pointed) }}
                    >
                        {fallen.map((share, number) => (
                            <div
                                key={number}
                                className="block"
                                data-left={level !== undefined && number >= level.at}
                                style={{
                                    left: (each - WIDE) / 2,
                                    width: WIDE,
                                    top: floor - (number + 1) * block - 40 * (1 - share),
                                    height: block - 4,
                                    opacity: share,
                                }}
                            />
                        ))}
                        {(count > 0 || !fallen.length) && <b style={{ top: floor - count * block - 50 }}>{count}</b>}
                        <span style={{ top: floor + 12 }}>{label}</span>
                    </div>
                );
            })}
            <div className="floor" style={{ top: floor }} />
        </div>
    );
}
