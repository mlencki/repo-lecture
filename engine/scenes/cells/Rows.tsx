import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { arrive, between, moment, since, withinVoice } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { variablesOf } from '../parts/sizes.ts';
import { columns, sizeWithin } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import { placing } from './places.ts';
import { gridOf, SIZES, strengthOf } from './schema.ts';

type Cells = SceneOf<'cells'>;
type Rows = NonNullable<Cells['rows']>;

function layout({ groups, marks, line, note }: Cells, rows: Rows) {
    const { places, names, wide } = gridOf(rows);
    const over = 60 + (groups.length && 84) + 40;
    const under = (marks.length && 52) + (line ? 44 : 0) + (note ? 64 : 0);
    const high = Math.min(104, (ROOM.height - over - under) / rows.length);
    const top = (ROOM.height - over - under - high * rows.length) / 2;
    return {
        names,
        wide,
        high,
        left: (ROOM.width - names - wide * places) / 2,
        top,
        grid: top + over,
        end: top + over + high * rows.length,
    };
}

const nameOf = (row: Rows[number], index: number) => row.name ?? String(index);

export function Rows({ scene, segment, before, time, rows }: SceneProps<'cells'> & { rows: Rows }) {
    const { title, heads, first, marks, note } = scene;
    const was = continued(scene, before?.scene);
    const move = arrive(segment, time);
    const [from, to] = [was?.rows ? layout(was, was.rows) : undefined, layout(scene, rows)];
    const part = (name: keyof typeof to) => between((from ?? to)[name], to[name], move);
    const [left, names, wide, high, grid, end] = [
        part('left'),
        part('names'),
        part('wide'),
        part('high'),
        part('grid'),
        part('end'),
    ];
    // What is said about the values, over them and by the line, changes when the values have come.
    const settled = withinVoice(segment, time, moment(segment, was ? 0.12 : 0.7) + 0.5, 0.6);
    const said = was && settled < 0.5 ? was : scene;
    /** How much of a word is seen that changes, or comes, when the values have. */
    const wordOpacity = (old: string | undefined, now: string | undefined) => {
        if (!was) return settled;
        return old === now ? 1 : Math.abs(2 * settled - 1);
    };
    const longest = rows.flatMap(({ cells }) => cells).toSorted((a, b) => columns(b) - columns(a))[0];
    const font = sizeWithin(wide - 16, longest, SIZES.value);
    const { places } = gridOf(rows);
    const oldFirst = was?.first ?? first;
    const { x, moved, lineAfter, hasOldGroups } = placing({
        left: left + names,
        wide,
        places,
        first,
        oldFirst,
        move,
        settled,
    });
    const edge = scene.line && lineAfter(scene.line.after, was?.line?.after);
    return (
        <div className="cells grid-of" style={variablesOf(SIZES)}>
            <div className="eyebrow" style={{ top: part('top') }}>
                {title}
            </div>
            {(was && hasOldGroups ? was : scene).groups.map(({ name, note, from, to }) => (
                <div
                    key={from}
                    className="group-of"
                    style={{ left: moved(from) + 4, width: (to - from + 1) * wide - 8, top: grid - 124 }}
                >
                    <b>{name}</b>
                    {note && (
                        <span style={{ fontSize: sizeWithin((to - from + 1) * wide, note, SIZES.note) }}>{note}</span>
                    )}
                </div>
            ))}
            {Array.from({ length: places }, (_, place) => (
                <small
                    key={place}
                    style={{
                        left: moved(first + place),
                        top: grid - 38,
                        width: wide,
                        fontSize: sizeWithin(wide - 6, heads?.[place] ?? '000', SIZES.head),
                    }}
                >
                    {heads?.[place] ?? first + place}
                </small>
            ))}
            {rows.map((row, index) => {
                const old = was?.rows?.find((each, place) => nameOf(each, place) === nameOf(row, index));
                const line = was?.rows?.indexOf(old as Rows[number]) ?? -1;
                const top = between(
                    (from?.grid ?? 0) + line * (from?.high ?? 0),
                    to.grid + index * to.high,
                    line < 0 ? 1 : move,
                );
                const box = { width: wide - 8, height: high - 14, lineHeight: `${high - 18}px`, fontSize: font };
                return (
                    <div key={nameOf(row, index)} style={{ opacity: was && !old ? move : 1 }}>
                        {row.name && (
                            <b className="row-name" style={{ left, top, lineHeight: `${high - 14}px` }}>
                                {row.name}
                            </b>
                        )}
                        {row.cells.map((value, place) => {
                            const before = old?.cells[first + place - oldFirst];
                            const stood = before === value;
                            const gone = !stood && before;
                            const from = moment(segment, was ? 0.12 : (0.7 * place) / places);
                            const come = stood ? 1 : since(time, from, 0.5);
                            const at = (before === undefined ? x(first + place) : moved(first + place)) + 4;
                            return (
                                <div key={place}>
                                    <i className="slot" style={{ ...box, left: at, top }} />
                                    {gone && (
                                        <span
                                            className="value"
                                            aria-hidden="true"
                                            style={{ ...box, left: at, top: top + 40 * come, opacity: 1 - come }}
                                        >
                                            {gone}
                                        </span>
                                    )}
                                    {value && (
                                        <span
                                            className="value"
                                            data-lit={row.lit.includes(first + place) || (old !== undefined && !stood)}
                                            data-shaded={scene.shade !== undefined}
                                            style={{
                                                ...box,
                                                left: at + 40 * (1 - come),
                                                top,
                                                opacity: come,
                                                // Never so strong that the number on it is hard to read.
                                                ...(scene.shade && {
                                                    background: `color-mix(in srgb, var(--accent) ${Math.round(45 * strengthOf(value, scene.shade))}%, var(--panel))`,
                                                }),
                                            }}
                                        >
                                            {value}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                );
            })}
            {marks.map((mark) => {
                const old = was?.marks.find(({ name }) => name === mark.name);
                return (
                    <div
                        key={mark.name}
                        className="pointer"
                        style={{
                            left: moved(mark.at, old?.at),
                            top: end - 4,
                            width: wide,
                            fontSize: sizeWithin(wide, mark.name, SIZES.pointer),
                            opacity: old || !was ? 1 : move,
                        }}
                    >
                        <i />
                        {mark.name}
                    </div>
                );
            })}
            {scene.line && edge !== undefined && (
                <>
                    <div
                        className="line-of"
                        style={{
                            left: edge - 2,
                            top: grid - 8,
                            height: end - grid + (marks.length && 52) + 40,
                            opacity: was?.line ? 1 : settled,
                        }}
                    />
                    <span
                        className="line-word"
                        style={{
                            top: end + (marks.length && 52) + 2,
                            opacity: was && !was.line ? settled : wordOpacity(was?.line?.label, scene.line.label),
                            ...(edge > ROOM.width / 2 ? { right: ROOM.width - edge + 14 } : { left: edge + 14 }),
                        }}
                    >
                        {(said.line ?? scene.line).label}
                    </span>
                </>
            )}
            {said.note && (
                <p
                    style={{
                        top: end + (marks.length && 52) + (scene.line ? 44 : 0) + 16,
                        opacity: wordOpacity(was?.note, note),
                    }}
                >
                    {said.note}
                </p>
            )}
        </div>
    );
}
