import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, rise } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest } from '../parts/text.ts';
import { merged, type Row, rowsOf } from './schema.ts';
import './merge.css';

const SIGNS = { stays: '', new: '+', replaced: '≠', lost: '×' };
const WORDS = { new: 'new', replaced: 'replaced', lost: 'lost' };
const SIZES = {
    name: { size: 27, line: 38, weight: 600 },
    row: { size: 23, line: 43, mono: true },
    key: { size: 23, line: 36 },
    joins: 74,
} satisfies Sizes;
const ROUND = 110;
const CARD = { least: 440, most: 530 };

const textOf = ({ name, value }: Row) => (value === undefined ? `${name} {}` : `${name}: ${value}`);

export function Scene({ scene, segment, before, time }: SceneProps<'merge'>) {
    const { old, over, result, deep } = scene;
    const stood = continued(scene, before?.scene);
    const out = merged(old.fields, over.fields, deep);
    const cards: { name: string; rows: Row[]; from: number }[] = [
        { name: old.name, rows: rowsOf(old.fields), from: 0 },
        { name: over.name, rows: rowsOf(over.fields), from: 0.2 },
        { name: result, rows: out, from: 0.45 },
    ];
    const high = 96 + SIZES.row.line * Math.max(...cards.map(({ rows }) => rows.length));
    const rows = cards.flatMap((card) => card.rows.map(textOf));
    const card = Math.min(CARD.most, Math.max(CARD.least, ROUND + widest(rows, SIZES.row)));
    const all = 3 * card + 2 * SIZES.joins;
    const room = roomFor(SIZES, (width) => (width < all ? Infinity : high + 60));
    /** An object is not counted beside what is in it, unless it is lost. */
    const countOf = (state: Row['state']) =>
        out.filter((row) => row.state === state && (row.value !== undefined || state === 'lost')).length;
    const come = (share: number) => (stood ? undefined : rise(time, moment(segment, share)));
    return (
        <Enlarged room={room} className="merge-of">
            <div className="sum" style={{ left: (room.width - all) / 2, top: room.top, width: all, height: high + 60 }}>
                {cards.map(({ name, rows, from }, index) => (
                    <div key={index} className="column">
                        {index > 0 && (
                            <span className="joins" style={come(from)}>
                                {index === 1 ? '+' : '='}
                            </span>
                        )}
                        <div className="card" data-result={index === 2} style={{ width: card, ...come(from) }}>
                            <h3>{name}</h3>
                            {rows.map((row, place) => (
                                <div
                                    key={place}
                                    className="line"
                                    data-state={row.state}
                                    data-inside={row.depth === 1}
                                    style={index === 2 ? come(0.5 + (0.35 * place) / rows.length) : undefined}
                                >
                                    <i>{SIGNS[row.state]}</i>
                                    <span>
                                        {row.name}
                                        <em>{row.value === undefined ? ' {}' : `: ${row.value}`}</em>
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
                <div className="key" style={{ top: high + 24, width: card - 10, ...come(0.85) }}>
                    {(['new', 'replaced', 'lost'] as const)
                        .filter((state) => out.some((row) => row.state === state))
                        .map((state) => (
                            <span key={state}>
                                <i>{SIGNS[state]}</i> {WORDS[state]}
                                {countOf(state) > 0 && `: ${countOf(state)}`}
                            </span>
                        ))}
                </div>
            </div>
        </Enlarged>
    );
}
