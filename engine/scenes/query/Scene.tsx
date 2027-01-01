import { easeLinear } from 'd3-ease';
import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, progress, withinVoice } from '../parts/motion.ts';
import { ROOM, roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { ADVANCE, columns as columnsOf, widest } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './query.css';

const SIZES = {
    name: { size: 22, line: 48, weight: 600, spacing: 0.06 },
    cell: { size: 23, line: 62, mono: true },
    did: { size: 23, line: 62, weight: 600 },
    sides: 24,
} satisfies Sizes;
const HEAD = 130;
const [NAMES, ROW] = [SIZES.name.line, SIZES.cell.line];
const [NARROW, GIVES] = [960 / ROOM.width, 1200 / ROOM.width];
const SIDES = 2 * SIZES.sides;
const DID = 130;

const areCut = (names: string[], rows: string[][], width: number) =>
    Math.max(widest(rows.flat(), SIZES.cell), widest(names, SIZES.name)) > width / names.length - 10;

function heightIn({ columns, rows, gives }: SceneOf<'query'>, width: number): number {
    const isCut =
        areCut(columns, rows, width * (gives ? NARROW : 1) - SIDES - DID) ||
        (gives &&
            areCut(
                gives.columns,
                gives.rows.map(({ cells }) => cells),
                width * (1 - GIVES) - SIDES,
            ));
    return isCut ? Infinity : HEAD + NAMES + Math.max(rows.length, gives?.rows.length ?? 0) * ROW;
}

/**
 * A line goes down the rows while the voice speaks: those the query takes are lit. A result is joined to the rows it
 * is made of.
 */
export function Scene({ scene, segment, time }: SceneProps<'query'>) {
    const { query, does, columns, rows, takes, gives } = scene;
    const room = roomFor(SIZES, (width) => heightIn(scene, width));
    const [narrow, right] = [room.width * NARROW, room.width * GIVES];
    const between = (narrow + right) / 2;
    const width = gives ? narrow : room.width;
    const top = HEAD + (room.height - HEAD - NAMES - rows.length * ROW) / 2;
    const scan = progress(time, moment(segment, 0.15), moment(segment, 0.6), easeLinear) * rows.length;
    const middle = (from: number, row: number) => from + NAMES + (row + 0.5) * ROW;
    const madeTop = gives ? HEAD + (room.height - HEAD - NAMES - gives.rows.length * ROW) / 2 : 0;
    const made = (index: number) => withinVoice(segment, time, moment(segment, 0.6 + index * 0.05), 0.5);
    const word = { reads: 'taken', deletes: 'deleted', changes: 'changed' }[does];
    const size = Math.min(34, Math.floor((room.width - 80) / (columnsOf(query) * ADVANCE)));
    return (
        <Enlarged room={room} className="query">
            <div className="run" data-does={does}>
                <div className="asked" style={{ fontSize: size }}>
                    {query}
                </div>
                <div className="grid" style={{ top, width }}>
                    <div className="names" style={{ gridTemplateColumns: `repeat(${columns.length}, 1fr) 130px` }}>
                        {columns.map((column, index) => (
                            <span key={index}>{column}</span>
                        ))}
                    </div>
                    {rows.map((row, index) => {
                        const passed = Math.min(1, Math.max(0, scan - index));
                        const taken = takes.includes(index + 1);
                        return (
                            <div
                                key={index}
                                className="row-of"
                                data-taken={taken && passed === 1}
                                style={{
                                    gridTemplateColumns: `repeat(${columns.length}, 1fr) 130px`,
                                    opacity: taken ? 1 : 1 - 0.55 * passed,
                                }}
                            >
                                <span className="light" style={{ opacity: taken ? passed : 0 }} />
                                {row.map((cell, place) => (
                                    <span key={place} className="cell">
                                        {cell}
                                    </span>
                                ))}
                                <span className="did" style={{ opacity: taken ? passed : 0 }}>
                                    {word}
                                </span>
                            </div>
                        );
                    })}
                    <div
                        className="scan"
                        style={{ top: NAMES + scan * ROW, opacity: scan > 0 && scan < rows.length ? 1 : 0 }}
                    />
                </div>
                {gives && (
                    <>
                        <svg width={room.width} height={room.height} aria-hidden="true">
                            {gives.rows.flatMap(({ from }, index) =>
                                from.map((row) => {
                                    const [a, b] = [middle(top, row - 1), middle(madeTop, index)];
                                    const tie = `${row}-${index}`;
                                    return (
                                        <path
                                            key={tie}
                                            style={{ opacity: made(index) }}
                                            d={`M${narrow} ${a}C${between} ${a} ${between} ${b} ${right} ${b}`}
                                        />
                                    );
                                }),
                            )}
                        </svg>
                        <div className="grid" style={{ top: madeTop, left: right, width: room.width - right }}>
                            <div
                                className="names"
                                style={{ gridTemplateColumns: `repeat(${gives.columns.length}, 1fr)` }}
                            >
                                {gives.columns.map((column, index) => (
                                    <span key={index}>{column}</span>
                                ))}
                            </div>
                            {gives.rows.map(({ cells }, index) => (
                                <div
                                    key={index}
                                    className="row-of"
                                    style={{
                                        gridTemplateColumns: `repeat(${cells.length}, 1fr)`,
                                        opacity: made(index),
                                    }}
                                >
                                    {cells.map((cell, place) => (
                                        <span key={place} className="cell">
                                            {cell}
                                        </span>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </Enlarged>
    );
}
