import type { SceneProps } from '../index.ts';
import { since } from '../parts/motion.ts';
import { printed } from '../parts/numbers.ts';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import './share.css';

const BAR = { top: 80, height: 130 };
const LIST = 290;

const percent = (value: number, whole: number) => `${printed.format(Math.round((value / whole) * 1000) / 10)}%`;

export function Scene({ scene, segment, before, time }: SceneProps<'share'>) {
    const { title, unit, whole, parts, rest } = scene;
    const { drawn, stood } = pointing({ scene, segment, before, time }, parts.length);
    const sum = parts.reduce((all, { value }) => all + value, 0);
    const all = Math.max(sum, whole);
    const x = (value: number) => (value / all) * ROOM.width;
    const grown = stood ? 1 : since(time, segment.start, 0.8);
    // Numbers that are written with a point may add up to a hair over the whole.
    const left = whole - sum > whole / 10_000 ? whole - sum : 0;
    const over = sum - whole > whole / 10_000;
    const entries = [...parts, ...(left ? [{ label: rest, value: left }] : [])];
    const allThere = drawn(parts.length - 1).come.opacity;
    const height = LIST + Math.ceil(entries.length / 2) * 92;
    let from = 0;
    return (
        <div className="share-of" style={{ top: (ROOM.height - height) / 2, height }}>
            <div className="eyebrow">
                {title}: {printed.format(whole)} {unit}
            </div>
            <div className="entire" style={{ ...BAR, width: x(whole) * grown }} />
            {parts.map(({ value }, index) => {
                const start = from;
                from += value;
                const { strength, lit } = drawn(index);
                return (
                    <div
                        key={index}
                        className="part"
                        data-lit={lit}
                        style={{ ...BAR, left: x(start) * grown, width: Math.max(3, x(value) * grown - 3) }}
                    >
                        <span className="colour" style={{ opacity: strength * (1 - (index % 2) * 0.35) }} />
                        {x(value) > 60 && <span className="badge">{index + 1}</span>}
                    </div>
                );
            })}
            {over && (
                <div className="limit" style={{ left: x(whole), top: BAR.top - 24, height: BAR.height + 48 }}>
                    <span>the limit</span>
                </div>
            )}
            <ol style={{ top: LIST }}>
                {entries.map(({ label, value }, index) => {
                    const named = index < parts.length;
                    const pointed = named ? drawn(index) : undefined;
                    return (
                        <li
                            key={index}
                            data-lit={pointed?.lit}
                            style={{ opacity: pointed ? emphasis(pointed) : 0.7 * allThere }}
                        >
                            <span className={named ? 'badge' : 'badge none'}>{named ? index + 1 : ''}</span>
                            <b>{percent(value, whole)}</b>
                            <span className="label">
                                {label}
                                <small>
                                    {printed.format(value)} {unit}
                                </small>
                            </span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
