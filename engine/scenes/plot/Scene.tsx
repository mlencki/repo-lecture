import { easeLinear } from 'd3-ease';
import { useMemo } from 'react';
import type { SceneProps } from '../index.ts';
import { dimmed, moment, progress } from '../parts/motion.ts';
import { printed } from '../parts/numbers.ts';
import { pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { type Font, widthOf } from '../parts/text.ts';
import { ticksOf } from './ticks.ts';
import './plot.css';

const AREA = { left: 130, right: ROOM.width - 300, top: 104, bottom: ROOM.height - 86 };

const LABEL = { size: 24, weight: 600 } satisfies Font;
const [BESIDE, CLEAR, ABOVE_AREA] = [22, 8, 40];
/** Where the label of a mark may stand, from its middle down: the nearest first. */
const HEIGHTS = [-18, 40, -48, 70, -78, 100, -108, 130, -138];

type Pair = [number, number];

function asFar(points: Pair[], x: number): Pair[] {
    const passed = points.filter(([each]) => each <= x);
    const next = points[passed.length];
    if (!next || !passed.length) return passed;
    const last = passed[passed.length - 1];
    const share = (x - last[0]) / (next[0] - last[0]);
    return [...passed, [x, last[1] + share * (next[1] - last[1])]];
}

export function Scene({ scene, segment, before, time }: SceneProps<'plot'>) {
    const { title, curves, marks, limit } = scene;
    const { drawn, stood } = pointing({ scene, segment, before, time }, curves.length);
    const { across, up } = useMemo(() => {
        const points = curves.flatMap((line) => line.points);
        return {
            across: ticksOf([...points.map(([x]) => x), ...marks.map((mark) => mark.x)], 8),
            up: ticksOf([...points.map(([, y]) => y), ...marks.map((mark) => mark.y), ...(limit ? [limit.y] : [])], 6),
        };
    }, [curves, marks, limit]);
    const [x0, x1] = [across[0], across[across.length - 1]];
    const [y0, y1] = [up[0], up[up.length - 1]];
    const x = (value: number) => AREA.left + ((value - x0) / (x1 - x0)) * (AREA.right - AREA.left);
    const y = (value: number) => AREA.bottom - ((value - y0) / (y1 - y0)) * (AREA.bottom - AREA.top);
    const least = Math.min(...curves.map(({ points }) => points[0][0]));
    const most = Math.max(...curves.map(({ points }) => points[points.length - 1][0]), ...marks.map((mark) => mark.x));
    const now = least + (most - least) * (stood ? 1 : progress(time, segment.voice, moment(segment, 0.8), easeLinear));
    const names: number[] = [];
    let under = 0;
    for (const { index, end } of curves
        .map(({ points }, index) => ({ index, end: y(points[points.length - 1][1]) }))
        .sort((a, b) => a.end - b.end)) {
        names[index] = Math.max(under, end - 18);
        under = names[index] + 38;
    }
    const drawnAt = (across: number) => {
        const value = x0 + ((across - AREA.left) / (AREA.right - AREA.left)) * (x1 - x0);
        const heights = curves
            .filter(({ points }) => points[0][0] <= value && value <= points[points.length - 1][0])
            .map(({ points }) => asFar(points, value).at(-1)?.[1] ?? 0);
        return [...heights, ...(limit ? [limit.y] : [])].map(y);
    };
    /** Where the label of a mark begins, or ends when it is turned: beside its mark, where no line runs through it. */
    const clearPlaceOf = (mark: (typeof marks)[number], turned: boolean): [number, number] => {
        const left = x(mark.x) + (turned ? -BESIDE : BESIDE);
        const width = widthOf(mark.label, LABEL) * (turned ? -1 : 1);
        const under = Array.from({ length: 13 }, (_, step) => left + (width * step) / 12).flatMap(drawnAt);
        const isClear = (base: number) =>
            base - LABEL.size > AREA.top - ABOVE_AREA &&
            base < AREA.bottom &&
            under.every((line) => line < base - LABEL.size - CLEAR || line > base + CLEAR);
        const places = HEIGHTS.map((height) => y(mark.y) + height);
        return [left, places.find(isClear) ?? places[0]];
    };
    return (
        <div className="plot">
            <div className="eyebrow">{title}</div>
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                {up.map((tick) => (
                    <path key={tick} className="grid" d={`M${AREA.left} ${y(tick)}H${AREA.right}`} />
                ))}
                {up.map((tick) => (
                    <text key={tick} className="tick" textAnchor="end" x={AREA.left - 16} y={y(tick) + 7}>
                        {printed.format(tick)}
                    </text>
                ))}
                {across.map((tick) => (
                    <text key={tick} className="tick" textAnchor="middle" x={x(tick)} y={AREA.bottom + 34}>
                        {printed.format(tick)}
                    </text>
                ))}
                {limit && <path className="limit" d={`M${AREA.left} ${y(limit.y)}H${AREA.right}`} />}
                {curves.map(({ name, points }, index) => {
                    const way = asFar(points, now);
                    if (!way.length) return null;
                    const [endX, endY] = way[way.length - 1];
                    const strength = dimmed(0.3, drawn(index).strength);
                    return (
                        <g key={name} data-line={index} style={{ opacity: strength }}>
                            <path
                                className="line"
                                d={`M${way.map(([a, b]) => `${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join('L')}`}
                            />
                            <circle cx={x(endX)} cy={y(endY)} r={8} />
                        </g>
                    );
                })}
                {marks.map((mark) => {
                    const turned = x(mark.x) > AREA.right - 420;
                    const [textX, textY] = clearPlaceOf(mark, turned);
                    return (
                        <g key={mark.label} className="mark" style={{ opacity: mark.x <= now ? 1 : 0 }}>
                            <circle cx={x(mark.x)} cy={y(mark.y)} r={13} />
                            <text x={textX} y={textY} textAnchor={turned ? 'end' : 'start'}>
                                {mark.label}
                            </text>
                        </g>
                    );
                })}
            </svg>
            {limit && (
                <span className="limit-name" style={{ right: ROOM.width - AREA.right, top: y(limit.y) - 34 }}>
                    {limit.label}
                </span>
            )}
            {curves.map(({ name, points }, index) => (
                <b
                    key={name}
                    data-line={index}
                    style={{
                        left: x(points[points.length - 1][0]) + 22,
                        top: names[index],
                        opacity: now >= points[points.length - 1][0] ? 1 : 0,
                    }}
                >
                    {name}
                </b>
            ))}
            <span className="axis" style={{ left: AREA.left, width: AREA.right - AREA.left }}>
                {scene.x}
            </span>
            <span className="axis up">{scene.y}</span>
        </div>
    );
}
