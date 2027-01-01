import { easeLinear } from 'd3-ease';
import type { SceneProps } from '../index.ts';
import { useArrowHead } from '../parts/Arrow.tsx';
import { continued } from '../parts/continued.ts';
import { moment, progress, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import './wrap.css';

const [SIDE, CORE, HEAD, FOOT, TOP, HIGH] = [186, 260, 66, 26, 60, 600];

export function Scene({ scene, segment, before, time }: SceneProps<'wrap'>) {
    const litArrow = useArrowHead('lit');
    const { call, layers, core, answer, turns } = scene;
    const stood = continued(scene, before?.scene);
    const count = layers.length;
    const wide = CORE + 2 * SIDE * count;
    const left = (ROOM.width - wide) / 2;
    const y = TOP + count * HEAD + (HIGH - count * (HEAD + FOOT)) / 2;
    const way = progress(time, segment.voice, moment(segment, 0.9), easeLinear);
    // The line starts before the first frame and ends after it; one that is turned away goes back the way it came.
    const [start, end] = [left - 60, left + wide + 60];
    const turn = left + SIDE * ((turns ?? count) - 0.25);
    const long = turns ? 2 * (turn - start) : end - start;
    const gone = way * long;
    const passed = (x: number, out: boolean) => {
        if (!turns) return gone >= x - start;
        if (x > turn + SIDE / 4) return false;
        return gone >= (out ? long - (x - start) : x - start);
    };
    const reached = (layer: number) => !turns || layer < turns;
    const d = turns ? `M${start} ${y}H${turn}V${y + 60}H${start}` : `M${start} ${y}H${end}`;
    const all = turns ? long + 60 : long;
    return (
        <div className="wrap-of">
            {layers.map(({ name, before: into, after }, layer) => {
                const x = left + layer * SIDE;
                const middle = x + SIDE / 2;
                // Turned away, the call goes out through the frames it came in by, on the same side.
                const back = turns ? middle : left + wide - layer * SIDE - SIDE / 2;
                return (
                    <div key={layer} style={{ opacity: reached(layer) ? 1 : 0.4 }}>
                        <div
                            className="layer"
                            data-lit={turns === layer + 1}
                            style={{
                                left: x,
                                width: wide - 2 * SIDE * layer,
                                top: TOP + layer * HEAD,
                                height: HIGH - layer * (HEAD + FOOT),
                            }}
                        >
                            <b>{name}</b>
                        </div>
                        {into && (
                            <span
                                style={{
                                    left: x + 8,
                                    width: SIDE - 16,
                                    bottom: ROOM.height - y + 16,
                                    opacity: passed(middle, false) ? 1 : 0.35,
                                }}
                            >
                                {into}
                            </span>
                        )}
                        {after && layer + 1 !== turns && reached(layer) && (
                            <span
                                style={{
                                    left: back - SIDE / 2 + 8,
                                    width: SIDE - 16,
                                    top: y + (turns ? 76 : 16),
                                    opacity: passed(back, true) ? 1 : 0.35,
                                }}
                            >
                                {after}
                            </span>
                        )}
                    </div>
                );
            })}
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                {litArrow.head}
                <path className="rail" d={d} />
                <path
                    d={d}
                    pathLength={1}
                    strokeDasharray={way < 1 ? `${(gone + (turns && gone > long / 2 ? 60 : 0)) / all} 2` : undefined}
                    markerEnd={way === 1 ? litArrow.end : undefined}
                />
            </svg>
            <div
                className="core"
                data-lit={!turns && passed(left + count * SIDE, false)}
                style={{ left: left + count * SIDE, width: CORE, top: y - 60, height: 120, opacity: turns ? 0.4 : 1 }}
            >
                {core}
            </div>
            <em style={{ left, top: 8, opacity: stood ? 1 : since(time, segment.start) }}>{call}</em>
            <em
                style={{
                    ...(turns ? { left } : { right: left }),
                    top: TOP + HIGH + 10,
                    opacity: since(time, moment(segment, 0.9)),
                }}
            >
                {answer}
            </em>
        </div>
    );
}
