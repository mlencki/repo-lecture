import { daysSince1970, formatDay } from '../../shared/lesson/days.ts';
import type { SceneProps } from '../index.ts';
import { dimmed, since } from '../parts/motion.ts';
import { PathHead } from '../parts/PathHead.tsx';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import './history.css';

const HIGH = 250;
const WORDS = 90;

export function Scene({ scene, segment, before, film, time }: SceneProps<'history'>) {
    const { path, moments } = scene;
    const life = film.histories?.[path];
    // Without git there are no bars: the line then stands higher, and all of it in the middle of the room.
    const line = life ? 360 : 240;
    const { drawn, stood } = pointing({ scene, segment, before, time }, moments.length);
    const [first, last] = [life?.from ?? moments[0].day, life?.to ?? (moments.at(-1) as { day: string }).day];
    const x = (text: string) =>
        12 +
        Math.min(
            1,
            Math.max(
                0,
                (daysSince1970(text) - daysSince1970(first)) / Math.max(1, daysSince1970(last) - daysSince1970(first)),
            ),
        ) *
            (ROOM.width - 24);
    const most = Math.max(1, ...(life?.counts ?? []));
    const wide = ROOM.width / (life?.counts.length ?? 1);
    const column = ROOM.width / moments.length;
    const commits = life?.counts.reduce((sum, count) => sum + count, 0);
    return (
        <div className="history">
            <PathHead
                path={path}
                remark={
                    life && `${commits} ${commits === 1 ? 'commit' : 'commits'}${life.whole ? '' : ', the newest ones'}`
                }
            />
            <svg width={ROOM.width} height={line + WORDS} aria-hidden="true">
                {life?.counts.map((count, index) => {
                    const begins = segment.start + index / life.counts.length;
                    const grown = stood ? 1 : since(time, begins);
                    const high = count ? Math.max(4, (count / most) * HIGH) * grown : 0;
                    return (
                        <rect
                            key={index}
                            x={index * wide + 1}
                            y={line - high}
                            width={Math.max(1, wide - 3)}
                            height={high}
                        />
                    );
                })}
                <path className="line" d={`M0 ${line}H${ROOM.width}`} />
                {moments.map((moment, index) => {
                    const { come, strength } = drawn(index);
                    const [from, to] = [x(moment.day), column * (index + 0.5)];
                    return (
                        <g key={index} style={{ opacity: come.opacity * dimmed(0.35, strength) }}>
                            <path
                                className="hangs"
                                d={`M${from} ${line}C${from} ${line + 50} ${to} ${line + 30} ${to} ${line + WORDS - 8}`}
                            />
                            <circle cx={from} cy={line} r={10} />
                        </g>
                    );
                })}
            </svg>
            {moments.map((moment, index) => {
                const pointed = drawn(index);
                return (
                    <div
                        key={index}
                        className="turning"
                        data-lit={pointed.lit}
                        style={{
                            left: column * index,
                            top: line + WORDS,
                            width: column,
                            transform: pointed.come.transform,
                            opacity: emphasis(pointed),
                        }}
                    >
                        <time>{formatDay(moment.day)}</time>
                        <p>{moment.label}</p>
                        {moment.commit && <code>{moment.commit.slice(0, 8)}</code>}
                    </div>
                );
            })}
        </div>
    );
}
