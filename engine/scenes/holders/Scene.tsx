import type { SceneProps } from '../index.ts';
import { useArrowHead } from '../parts/Arrow.tsx';
import { continued } from '../parts/continued.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, moment, since } from '../parts/motion.ts';
import { emphasis, pointing, standing } from '../parts/pointing.ts';
import { ROOM, type Room, roomFor } from '../parts/room.ts';
import { widthOf } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import { BOX, GONE, ROUND, remarkOn, SIZES, stateOf, UNHELD } from './schema.ts';
import './holders.css';

type Holders = SceneOf<'holders'>;

const HIGH = 128;
const HEAD = 60;
const [LINES, APART] = [400, 24];

function layoutOf(scene: Holders) {
    const { title, holders, things } = scene;
    const wide = [
        ...holders.map((holder) =>
            Math.max(widthOf(holder.name, SIZES.name), widthOf(remarkOn(holder, scene), SIZES.note)),
        ),
        ...things.map(({ name, value = '', cells = [] }) =>
            Math.max(
                widthOf(name, SIZES.name) + SIZES.between + widthOf(value, SIZES.value),
                cells.length * SIZES.piecewidth,
            ),
        ),
    ];
    const box = Math.min(BOX.width, Math.max(360, ...wide.map((width) => width + ROUND)));
    const height =
        (title ? HEAD : 0) +
        Math.max(
            holders.length * (BOX.height + APART),
            things.length * ((things.some(({ cells }) => cells) ? HIGH : BOX.height) + APART),
        );
    return { box, room: roomFor(SIZES, (width) => (width < 2 * box + LINES ? Infinity : height)) };
}

/** The room on its way (0 to 1) from the picture before to the one it moves on to. */
function roomBetween(from: Room | undefined, to: Room, move: number): Room {
    if (!from) return to;
    const scale = between(from.scale, to.scale, move);
    const top = between(from.top, to.top, move);
    return { ...to, scale, top, width: ROOM.width / scale, height: ROOM.height / scale };
}

/** The place of a line among those that end on the same box: they do not all end in one point. */
const spread = (list: string[], id: string) =>
    (list.indexOf(id) - (list.length - 1) / 2) * Math.min(22, 70 / Math.max(1, list.length - 1));

export function Scene({ scene, segment, before, time }: SceneProps<'holders'>) {
    const arrow = useArrowHead();
    const litArrow = useArrowHead('lit');
    const { title, holders, things, holds } = scene;
    const was = continued(scene, before?.scene);
    const move = was ? since(time, moment(segment, 0.2), 0.8) : 1;
    const [from, to] = [was && layoutOf(was), layoutOf(scene)];
    const widening = was ? arrive(segment, time) : 1;
    const room = roomBetween(from?.room, to.room, widening);
    const width = between((from ?? to).box, to.box, widening);
    /** Words that were not there before come when their box is as wide as they need. */
    const wordsOf = (isNew: boolean) => ({ opacity: was && isNew ? Math.max(0, 4 * widening - 3) : 1 });
    const right = room.width - width;
    const pointed = pointing({ scene, segment, before, time }, holders.length);
    // What is said of a holder or a thing holds when the lines have come to where they lead.
    const told = was && move < 0.5 ? was : scene;
    const retelling = Math.abs(2 * move - 1);
    const drawn = (index: number) => (was ? standing(pointed.drawn(index)) : pointed.drawn(index));
    const head = title ? HEAD : 0;
    const place = (count: number, index: number) => head + ((index + 0.5) * (room.height - head)) / count;
    const stood = (id: string) => {
        const index = was?.things.findIndex((thing) => thing.id === id) ?? -1;
        return was && index >= 0 ? place(was.things.length, index) : undefined;
    };
    /** Where a hold led in the scene before: a holder's first hold is still its first. */
    const led = (from: string, turn: number) => {
        const old = was?.holds.filter((hold) => hold.from === from)[turn];
        return old && stood(old.to);
    };
    const order = (id: string) => holders.findIndex((holder) => holder.id === id);
    const hasCome = (holder: Holders['holders'][number]) =>
        was !== undefined || drawn(holders.indexOf(holder)).come.opacity > 0.5;
    return (
        <Enlarged room={room} className="holders">
            {title && <div className="eyebrow">{title}</div>}
            <svg width={room.width} height={room.height} aria-hidden="true">
                {arrow.head}
                {litArrow.head}
                {holds.map(({ from, to }) => {
                    const [a, b] = [order(from), things.findIndex((thing) => thing.id === to)];
                    const out = holds.filter((hold) => hold.from === from).map((hold) => hold.to);
                    const into = holds.filter((hold) => hold.to === to).map((hold) => hold.from);
                    const y1 = place(holders.length, a) + spread(out, to);
                    const now = place(things.length, b);
                    const old = led(from, out.indexOf(to));
                    const y2 = between(old ?? now, now, move) + spread(into, from);
                    const pointed = drawn(a);
                    const isLost = things[b].gone;
                    const isLit = pointed.lit || isLost === true;
                    const bend = (right - width) * 0.375;
                    return (
                        <path
                            key={`${from}-${to}`}
                            data-gone={holders[a].gone || isLost}
                            data-lit={isLit}
                            style={{ opacity: emphasis(pointed) * (was && old === undefined ? move : 1) }}
                            markerEnd={isLit ? litArrow.end : arrow.end}
                            d={`M${width} ${y1}C${width + bend} ${y1} ${right - bend} ${y2} ${right - 6} ${y2}`}
                        />
                    );
                })}
            </svg>
            {holders.map((holder, index) => {
                const pointed = drawn(index);
                const old = was?.holders.find(({ id }) => id === holder.id);
                const words = wordsOf(old?.name !== holder.name);
                const [oldRemark, newRemark] = [was && old ? remarkOn(old, was) : '', remarkOn(holder, scene)];
                const remark = told === scene ? newRemark : oldRemark;
                return (
                    <div
                        key={holder.id}
                        className="box-of"
                        data-gone={holder.gone}
                        data-lit={pointed.lit}
                        style={{
                            width,
                            height: BOX.height,
                            left: 0,
                            top: place(holders.length, index) - BOX.height / 2,
                            transform: pointed.come.transform,
                            opacity: emphasis(pointed),
                        }}
                    >
                        <b style={words}>{holder.name}</b>
                        {remark && (
                            <small style={{ opacity: was && oldRemark !== newRemark ? retelling : 1 }}>{remark}</small>
                        )}
                    </div>
                );
            })}
            {things.map((thing, index) => {
                const { id, name, value, cells } = thing;
                const thingTold = told.things.find((each) => each.id === id);
                const state = thingTold ? stateOf(thingTold, told, hasCome) : '';
                const height = cells ? HIGH : BOX.height;
                const now = place(things.length, index);
                const old = stood(id);
                const before = was?.things.find((each) => each.id === id);
                const words = wordsOf(before?.name !== name || before.value !== value);
                return (
                    <div
                        key={id}
                        className="box-of thing"
                        data-none={state === GONE || state === UNHELD}
                        style={{
                            width,
                            height,
                            left: right,
                            top: between(old ?? now, now, arrive(segment, time)) - height / 2,
                            opacity: was && old === undefined ? since(time, segment.voice, 0.6) : 1,
                        }}
                    >
                        <b style={words}>
                            {name}
                            {value !== undefined && <code>{value}</code>}
                            {cells && state && <small>{state}</small>}
                        </b>
                        {cells ? (
                            <div className="pieces">
                                {cells.map((piece, at) => (
                                    <code key={at}>{piece}</code>
                                ))}
                            </div>
                        ) : (
                            state && <small>{state}</small>
                        )}
                    </div>
                );
            })}
        </Enlarged>
    );
}
