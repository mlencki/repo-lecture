import type { SceneProps } from '../index.ts';
import { useArrowHead } from '../parts/Arrow.tsx';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, rise, since } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest } from '../parts/text.ts';
import { endOf } from './schema.ts';
import './schema.css';

const CARD = 380;
const GAP = 80;
const SIZES = {
    table: { size: 24, line: 60, weight: 600 },
    field: { size: 24, line: 44, mono: true },
} satisfies Sizes;
const ROUND = 60;
const SMALLEST = 17;
const [HEAD, FIELD] = [SIZES.table.line, SIZES.field.line];
const FOOT = 12;
// The distance between two lines that run side by side, and from the cards down to the first line under them.
const APART = 14;
const UNDER = 24;
// How much of that distance two lines keep where they leave or enter rows at the same height.
const NUDGE = 0.4;

/**
 * A relation runs from the row of one field to that of another, between the cards; under them where they are not
 * neighbours.
 */
export function Scene({ scene, segment, time }: SceneProps<'schema'>) {
    const arrow = useArrowHead();
    const { tables } = scene;
    const relations = scene.relations ?? [];
    const count = tables.length;
    const longest = widest(
        tables.flatMap(({ fields }) => fields.map(({ name, type = '' }) => name + type)),
        SIZES.field,
    );
    const size = Math.max(SMALLEST, Math.min(1, (CARD - ROUND) / longest) * SIZES.field.size);
    const sizes = { ...SIZES, field: { ...SIZES.field, size } };
    const heightOf = (index: number) => HEAD + tables[index].fields.length * FIELD + FOOT;
    const tallest = Math.max(...tables.map((_, index) => heightOf(index)));
    const far = relations.filter((relation) => Math.abs(placeOf(relation.from).index - placeOf(relation.to).index) > 1);
    const height = tallest + (far.length ? UNDER + (far.length - 1) * APART : 0);
    const needed = count * CARD + (count - 1) * GAP;
    const room = roomFor(sizes, (width) => (width < needed ? Infinity : height));
    const { top } = room;
    const left = (index: number) => (room.width - needed) / 2 + index * (CARD + GAP);

    function placeOf(end: string) {
        const { table, field } = endOf(end);
        const index = tables.findIndex((each) => each.id === table);
        const row = field === undefined ? -1 : tables[index].fields.findIndex((each) => each.name === field);
        return { index, row, y: row < 0 ? HEAD / 2 : HEAD + (row + 0.5) * FIELD };
    }
    // The tables come over the first half of the voice, the relations over the rest.
    const comes = (index: number) => moment(segment, (0.5 * index) / count);
    const joined = (index: number) => since(time, moment(segment, 0.55 + (0.4 * index) / relations.length));

    const lines = relations.map((relation, index) => {
        const from = placeOf(relation.from);
        const to = placeOf(relation.to);
        // Each line keeps its own distance from the middle of a room, so that no two run on each other.
        const shift = (index - (relations.length - 1) / 2) * APART;
        // And its own height in a row: two lines that leave rows level with each other would else lie on each other.
        const y1 = top + from.y + shift * NUDGE;
        const y2 = top + to.y + shift * NUDGE;
        // The side of a card a line leaves or enters by, toward the other card, and the middle of the room on that side.
        const edge = (card: number, right: boolean) => left(card) + (right ? CARD : 0);
        const beside = (card: number, right: boolean) => edge(card, right) + (right ? 1 : -1) * (GAP / 2) + shift;
        if (from.index === to.index) {
            // Within one table the line turns in the room beside it: at the right of the first card, else at the left.
            const right = from.index === 0;
            return `M${edge(from.index, right)},${y1}H${beside(from.index, right)}V${y2}H${edge(to.index, right)}`;
        }
        const right = to.index > from.index;
        if (Math.abs(to.index - from.index) === 1)
            return `M${edge(from.index, right)},${y1}H${beside(from.index, right)}V${y2}H${edge(to.index, !right)}`;
        const under = top + tallest + UNDER + far.indexOf(relation) * APART;
        return `M${edge(from.index, right)},${y1}H${beside(from.index, right)}V${under}H${beside(to.index, !right)}V${y2}H${edge(to.index, !right)}`;
    });

    return (
        <Enlarged room={room} className="schema">
            {tables.map((table, index) => (
                <div
                    className="card"
                    key={table.id}
                    data-table={table.id}
                    style={{
                        left: left(index),
                        top,
                        width: CARD,
                        height: heightOf(index),
                        ...rise(time, comes(index)),
                    }}
                >
                    <h3>{table.name}</h3>
                    {table.fields.map((field) => {
                        // A field that a relation starts from or ends in is lit when the relation comes.
                        const lit = Math.max(
                            0,
                            ...relations.map((relation, each) =>
                                [relation.from, relation.to].includes(`${table.id}.${field.name}`) ? joined(each) : 0,
                            ),
                        );
                        return (
                            <div
                                className="field"
                                key={field.name}
                                data-field={field.name}
                                data-key={field.key === true}
                            >
                                <span className="light" style={{ opacity: lit }} />
                                <span className="name">{field.name}</span>
                                {field.type && <span className="type">{field.type}</span>}
                            </div>
                        );
                    })}
                </div>
            ))}
            <svg width={room.width} height={room.height} aria-hidden="true">
                {arrow.head}
                {lines.map((line, index) => (
                    <path
                        className="link"
                        key={index}
                        d={line}
                        markerEnd={arrow.end}
                        style={{ opacity: joined(index) }}
                    />
                ))}
            </svg>
        </Enlarged>
    );
}
