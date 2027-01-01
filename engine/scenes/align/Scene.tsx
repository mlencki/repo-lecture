import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { arrive, between, moment, rise } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { type Sizes, variablesOf } from '../parts/sizes.ts';
import { ADVANCE } from '../parts/text.ts';
import { widthsOf } from './schema.ts';
import './align.css';

const SIZES = {
    name: { size: 26, line: 36, weight: 600 },
    count: { size: 24, line: 32 },
    note: { size: 28, line: 40 },
} satisfies Sizes;
const [NAME, GAP, ROW] = [330, 12, 124];
const LARGEST = 45;

export function Scene({ scene, segment, before, time }: SceneProps<'align'>) {
    const { layers, columns, lit, note } = scene;
    const was = continued(scene, before?.scene);
    const move = arrive(segment, time);
    // Half a letter is free at either side of a piece.
    const widths = widthsOf(columns).map((width) => width + 1);
    const all = widths.reduce((sum, width) => sum + width, 0);
    const letter = Math.min(LARGEST * ADVANCE, (ROOM.width - NAME - columns.length * GAP) / all);
    const left = (ROOM.width - NAME - all * letter - columns.length * GAP) / 2;
    const starts = widths.map(
        (_, index) => left + NAME + widths.slice(0, index).reduce((sum, width) => sum + width * letter + GAP, 0),
    );
    const topWith = (note?: string) => (ROOM.height - layers.length * ROW - (note ? 70 : 0)) / 2;
    const top = between(topWith((was ?? scene).note), topWith(note), move);
    const is = (list: number[] | undefined, index: number) => Number(list?.includes(index + 1) ?? false);
    return (
        <div className="align-of" style={variablesOf(SIZES)}>
            {columns.map((_, index) => (
                <i
                    key={index}
                    style={{
                        left: starts[index],
                        width: widths[index] * letter,
                        top: top - 10,
                        height: layers.length * ROW,
                        opacity: between(is(was?.lit, index), is(lit, index), move),
                    }}
                />
            ))}
            {layers.map((name, layer) => {
                const long = columns.reduce((sum, column) => sum + [...column[layer]].length, 0);
                const come = was ? undefined : rise(time, moment(segment, (0.8 * layer) / layers.length));
                return (
                    <div key={name} className="layer" style={{ top: top + layer * ROW, ...come }}>
                        <b style={{ left }}>
                            {name}
                            <small>{long} long</small>
                        </b>
                        {columns.map((column, index) => (
                            <span
                                key={index}
                                data-none={!column[layer]}
                                data-lit={is(lit, index) === 1}
                                style={{
                                    left: starts[index],
                                    width: widths[index] * letter,
                                    fontSize: letter / ADVANCE,
                                }}
                            >
                                {column[layer]}
                            </span>
                        ))}
                    </div>
                );
            })}
            {note && (
                <p
                    style={{
                        top: top + layers.length * ROW + 20,
                        ...(was && was.note === note ? undefined : rise(time, moment(segment, 0.8))),
                    }}
                >
                    {note}
                </p>
            )}
        </div>
    );
}
