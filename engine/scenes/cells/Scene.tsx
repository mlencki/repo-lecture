import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { arrive, between, moment, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { Rows } from './Rows.tsx';
import './cells.css';

/**
 * Of a place before it is enlarged: with the number under it, a name that points at it, and the tip over the first
 * name.
 */
const PLACE = { width: 140, height: 170, name: 38, tip: 11 };
const [TITLE, NOTE] = [80, 138];

function layout({ cells = [], marks }: { cells?: string[]; marks: unknown[] }) {
    const k = Math.min(1.7, 12 / cells.length);
    const high = (PLACE.height + PLACE.name * marks.length) * k;
    const top = (ROOM.height - TITLE - high - NOTE) / 2 + TITLE;
    return { k, top, left: (ROOM.width - cells.length * PLACE.width * k) / 2, note: top + high + 50 };
}

/** The values of a row; `key` is the value and which of its like it is, so that equal values are told apart. */
const named = (cells: string[]) =>
    cells.map((value, index) => ({
        value,
        index,
        key: `${value}\n${cells.slice(0, index).filter((each) => each === value).length}`,
    }));

export function Scene(props: SceneProps<'cells'>) {
    return props.scene.rows ? <Rows {...props} rows={props.scene.rows} /> : <Row {...props} />;
}

function Row({ scene, segment, before, time }: SceneProps<'cells'>) {
    const was = continued(scene, before?.scene);
    const move = arrive(segment, time);
    // The places move with the row when it grows, so that a value that stays in its place is seen to stay.
    const [from, to] = [layout(was ?? scene), layout(scene)];
    const part = (name: keyof typeof to) => between(from[name], to[name], was ? move : 1);
    const [k, top, edge] = [part('k'), part('top'), part('left')];
    const x = (index: number) => edge + index * PLACE.width * k;
    const now = named(scene.cells ?? []);
    const old = was ? named(was.cells ?? []) : [];
    const lit = (row: typeof scene | undefined, number: number) => Number(row?.lit.includes(number) ?? false);
    return (
        <div className="cells" style={{ fontSize: 25 * k }}>
            <div className="eyebrow" style={{ top: top - TITLE }}>
                {scene.title}
            </div>
            {now.map(({ value, index }) => (
                <div key={index} className="place" style={{ left: x(index), top }}>
                    <i />
                    {/* The light of a place that holds something lies on what it holds, and travels with it. */}
                    {!value && (
                        <i
                            className="light"
                            style={{
                                opacity: between(
                                    lit(was, scene.first + index),
                                    lit(scene, scene.first + index),
                                    was ? move : 1,
                                ),
                            }}
                        />
                    )}
                    <span>{scene.first + index}</span>
                </div>
            ))}
            {old
                .filter(({ key, value }) => value && !now.some((each) => each.key === key))
                .map(({ key, value, index }) => (
                    <div
                        key={`gone ${key}`}
                        className="held"
                        aria-hidden="true"
                        style={{ left: x(index), top: top - 60 * k * move, opacity: 1 - move }}
                    >
                        {value}
                    </div>
                ))}
            {now
                .filter(({ value }) => value)
                .map(({ key, value, index }) => {
                    const from = old.find((each) => each.key === key);
                    const strength = between(
                        from && was ? lit(was, was.first + from.index) : 0,
                        lit(scene, scene.first + index),
                        was ? move : 1,
                    );
                    return (
                        <div
                            key={key}
                            className="held"
                            data-lit={lit(scene, scene.first + index) === 1}
                            style={{
                                left: between(x(from?.index ?? index), x(index), move),
                                top: from || !was ? top : top - 60 * k * (1 - move),
                                opacity: from || !was ? 1 : move,
                            }}
                        >
                            <i style={{ opacity: strength }} />
                            <span>{value}</span>
                        </div>
                    );
                })}
            {scene.marks.map((mark, number) => {
                const from = was?.marks.find(({ name }) => name === mark.name);
                const above = scene.marks.slice(0, number).filter((other) => other.at === mark.at).length;
                return (
                    <div
                        key={mark.name}
                        className="pointer"
                        style={{
                            left: between(
                                x(from && was ? from.at - was.first : mark.at - scene.first),
                                x(mark.at - scene.first),
                                move,
                            ),
                            top: top + (PLACE.height + (above && PLACE.tip) + above * PLACE.name) * k,
                            opacity: from || !was ? 1 : move,
                        }}
                    >
                        {above === 0 && <i />}
                        {mark.name}
                    </div>
                );
            })}
            {scene.note && (
                <p
                    style={{
                        top: part('note'),
                        opacity: was?.note === scene.note ? 1 : since(time, moment(segment, was ? 0.2 : 0.7)),
                    }}
                >
                    {scene.note}
                </p>
            )}
        </div>
    );
}
