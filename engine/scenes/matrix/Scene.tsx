import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { arrive, between, moment, since } from '../parts/motion.ts';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { variablesOf } from '../parts/sizes.ts';
import { inAll, SIZES, sizeIn, sizesOf } from './schema.ts';
import './matrix.css';

const [TITLE, HEAD] = [64, 56];

export function Scene({ scene, segment, before, time }: SceneProps<'matrix'>) {
    const { title, columns, rows, all, at, column, note } = scene;
    const was = continued(scene, before?.scene);
    const { drawn } = pointing({ scene, segment, before, time }, rows.length);
    const { names, wide } = sizesOf(scene);
    const foot = (all ? 54 : 0) + (note ? 54 : 0) + 16;
    const high = Math.min(96, (ROOM.height - TITLE - HEAD - foot) / rows.length);
    const left = (ROOM.width - names - wide * columns.length) / 2;
    const top = (ROOM.height - TITLE - HEAD - foot - high * rows.length) / 2;
    const grid = top + TITLE + HEAD;
    const end = grid + high * rows.length;
    const x = (index: number) => left + names + index * wide;
    const move = arrive(segment, time);
    const common = all ? inAll(scene) : [];
    // What holds for every row is said once every row is there.
    const whole = was ? 1 : drawn(rows.length - 1).come.opacity;
    const says = moment(segment, was ? 0.2 : 0.65);
    const found = was?.all ? 1 : whole * since(time, says, 0.5);
    const noted = was?.note === note ? 1 : whole * since(time, says, 0.5);
    /** How far the light lies on a cell: on the row, the column, or where the two that are named meet. */
    const light = (one: typeof scene | undefined, row: number, place: number) =>
        Number(
            one !== undefined &&
                (one.at !== undefined || one.column !== undefined) &&
                (one.at === undefined || one.at === row + 1) &&
                (one.column === undefined || one.column === place + 1),
        );
    return (
        <div className="matrix" style={variablesOf(SIZES)}>
            <div className="eyebrow" style={{ left, top }}>
                {title}
            </div>
            {columns.map((name, index) => (
                <b
                    key={name}
                    className="column-name"
                    data-lit={column === index + 1}
                    style={{
                        left: x(index),
                        top: top + TITLE,
                        width: wide,
                        fontSize: sizeIn(wide, name, SIZES.column),
                    }}
                >
                    {name}
                </b>
            ))}
            {rows.map(({ name, cells }, row) => {
                const pointed = drawn(row);
                const come = was ? { opacity: 1, transform: 'none' } : pointed.come;
                return (
                    <div
                        key={name}
                        className="line-in"
                        style={{
                            left,
                            width: names + wide * columns.length,
                            top: grid + row * high,
                            height: high,
                            ...come,
                        }}
                    >
                        <b
                            data-lit={at === row + 1}
                            style={{
                                lineHeight: `${high}px`,
                                opacity: at === undefined ? 1 : emphasis({ ...pointed, come }),
                            }}
                        >
                            {name}
                        </b>
                        {cells.map((cell, place) => (
                            <div key={place} className="cell-in" style={{ left: names + place * wide, width: wide }}>
                                <i
                                    className="light"
                                    style={{
                                        opacity: between(
                                            light(was, row, place),
                                            light(scene, row, place),
                                            was ? move : 1,
                                        ),
                                    }}
                                />
                                {cell === 'yes' || cell === 'no' ? (
                                    <i className="dot" data-yes={cell === 'yes'} role="img" aria-label={cell} />
                                ) : (
                                    <span style={{ fontSize: sizeIn(wide, cell, SIZES.cell) }}>{cell}</span>
                                )}
                            </div>
                        ))}
                    </div>
                );
            })}
            {common.map((index) => (
                <i
                    key={index}
                    className="common"
                    style={{
                        left: x(index) + 8,
                        width: wide - 16,
                        top: top + TITLE - 2,
                        height: end - top - TITLE + 8,
                        opacity: found,
                    }}
                />
            ))}
            {all && (
                <p className="found" style={{ top: end + 16, opacity: found }}>
                    {!common.length
                        ? 'In every row: none'
                        : `In every row: ${common.length > 4 ? `${common.length} of them` : common.map((index) => columns[index]).join(', ')}`}
                </p>
            )}
            {note && <p style={{ top: end + 16 + (all ? 54 : 0), opacity: noted }}>{note}</p>}
        </div>
    );
}
