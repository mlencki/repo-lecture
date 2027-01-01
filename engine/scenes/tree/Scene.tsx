import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, dimmed } from '../parts/motion.ts';
import { pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest, widthOf } from '../parts/text.ts';
import { type Row, rowsOf } from './schema.ts';
import './tree.css';

const SIZES = {
    name: { size: 24, line: 48, mono: true },
    note: { size: 24, line: 48 },
    sides: 40,
    row: 48,
} satisfies Sizes;
const ROW = SIZES.row;
const PAD = 24;
const INDENT = 40;
const BETWEEN = 60;
const LEAST = 760;
const EDGE = 8;

function widthsOf(rows: Row[]) {
    const names = Math.max(...rows.map(({ name, depth }) => depth * INDENT + widthOf(`${name}/`, SIZES.name)));
    const notes = widest(
        rows.map(({ note = '' }) => note),
        SIZES.note,
    );
    const beside = names + BETWEEN;
    return { beside, width: Math.max(LEAST, beside + notes + 2 * SIZES.sides + EDGE) };
}

const onWay = (row: Row, lit: Row | undefined) =>
    lit !== undefined && (lit.path === row.path || lit.path.startsWith(`${row.path}/`));

export function Scene({ scene, segment, before, time }: SceneProps<'tree'>) {
    const rows = rowsOf(scene.entries);
    const find = (entry: number | undefined) =>
        entry === undefined ? -1 : rows.findIndex((row) => row.entry === entry);
    const now = find(scene.at);
    // The light comes from the row it was on in this same tree; the rows do not come in again when it is taken off.
    const { drawn, stood } = pointing({ scene, segment, before, time }, rows.length);
    const lit = stood?.at;
    const was = lit === undefined ? now : find(lit);
    const move = arrive(segment, time);
    const strong = (row: Row, light: Row | undefined) => Number(light === undefined || onWay(row, light));
    const height = rows.length * ROW + 2 * PAD;
    const { beside, width } = widthsOf(rows);
    const room = roomFor(SIZES, (free) => (free < width ? Infinity : height));
    return (
        <Enlarged room={room} className="tree">
            <div className="folders" style={{ left: (room.width - width) / 2, top: room.top, width, height }}>
                {scene.at !== undefined && (
                    <div
                        className="light"
                        style={{ top: PAD + between(was, now, move) * ROW, opacity: lit === undefined ? move : 1 }}
                    />
                )}
                {rows.map((row, index) => {
                    const strength = between(
                        strong(row, stood ? rows[find(lit)] : rows[now]),
                        strong(row, rows[now]),
                        move,
                    );
                    return (
                        <div
                            className="row"
                            key={row.path}
                            data-lit={index === now}
                            data-way={onWay(row, rows[now])}
                            data-folder={row.folder}
                            style={{ top: PAD + index * ROW, ...drawn(index).come }}
                        >
                            <span
                                className="name"
                                style={{ marginLeft: row.depth * INDENT, opacity: dimmed(0.5, strength) }}
                            >
                                {row.name}
                                {row.folder && '/'}
                            </span>
                            {row.note && (
                                <span className="note" style={{ left: beside }}>
                                    {row.note}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </Enlarged>
    );
}
