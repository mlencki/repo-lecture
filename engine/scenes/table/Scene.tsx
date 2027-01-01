import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, dimmed } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { rowsOf, widest } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './table.css';

const SIZES = {
    head: { size: 21, line: 32, weight: 600, spacing: 0.08, capitals: true },
    cell: { size: 24, line: 32 },
    sides: 24,
    ends: 12,
} satisfies Sizes;

/** The height of a table so wide. A word that is wider than its column would be broken: there the table has no height. */
function heightIn({ columns, rows }: SceneOf<'table'>, width: number): number {
    const room = width / columns.length - 2 * SIZES.sides;
    const words = rows.flat().flatMap((cell) => cell.split(' '));
    const heads = columns.map((column) => column.toUpperCase());
    if (widest(words, SIZES.cell) > room || widest(heads, SIZES.head) > room) return Infinity;
    const heightOf = (row: string[]) =>
        Math.max(...row.map((cell) => rowsOf(cell, room, SIZES.cell))) * SIZES.cell.line + 2 * SIZES.ends;
    return rows.reduce((sum, row) => sum + heightOf(row), SIZES.head.line + 2 * SIZES.ends);
}

/** The light comes up as the segment starts, or stays on a row that was lit before. */
export function Scene({ scene, segment, before, time }: SceneProps<'table'>) {
    const was = sameBut(scene, before?.scene, 'mark');
    const come = arrive(segment, time);
    const lit = (mark: number[] | undefined, row: number) => Number(mark?.includes(row) ?? false);
    const strong = (mark: number[] | undefined, row: number) => Number(mark === undefined || mark.includes(row));
    const room = roomFor(SIZES, (width) => heightIn(scene, width));
    return (
        <Enlarged room={room} className="table">
            <table>
                <thead>
                    <tr>
                        {scene.columns.map((column, index) => (
                            <th key={index}>{column}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {scene.rows.map((row, index) => {
                        const marked = scene.mark?.includes(index + 1) ?? false;
                        const strength = between(lit(was?.mark, index + 1), lit(scene.mark, index + 1), come);
                        const words = between(
                            strong(was ? was.mark : scene.mark, index + 1),
                            strong(scene.mark, index + 1),
                            come,
                        );
                        return (
                            <tr key={index} data-marked={marked}>
                                {row.map((cell, place) => (
                                    <td key={place}>
                                        {place === 0 && <span className="light" style={{ opacity: strength }} />}
                                        <span className="cell" style={{ opacity: dimmed(0.55, words) }}>
                                            {cell}
                                        </span>
                                    </td>
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </Enlarged>
    );
}
