import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { arrive, between, moment, progress } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest } from '../parts/text.ts';
import './viewport.css';

const SIZES = {
    name: { size: 26, line: 36, weight: 600 },
    count: { size: 24, line: 36, mono: true },
    item: { size: 26, line: 54, weight: 500, mono: true },
    sum: { size: 26, line: 44 },
} satisfies Sizes;
const ROW = SIZES.item.line;
const [HEAD, FOOT, STRIP, PANEL] = [54, 62, 420, 760];
const [NUMBER, WORDS] = [130, 640];
/** The least height of an item in the strip, when there is room to enlarge the rest. */
const THIN = 12;

export function Scene({ scene, segment, before, time }: SceneProps<'viewport'>) {
    const { whole, part, items, size, from, at } = scene;
    const was = continued(scene, before?.scene);
    // One or two items on is a step; further, the frame is seen to slide.
    const far = was !== undefined && Math.abs(from - was.from) > 2;
    const move = far
        ? progress(time, segment.voice, Math.min(moment(segment, 0.7), segment.voice + 2.5))
        : arrive(segment, time);
    const first = between(was?.from ?? from, from, move);
    const cursor = at === undefined ? undefined : between(was?.at ?? at, at, move);
    // The words under it say where it is, not where it is going.
    const said = was && move < 1 ? was : scene;
    const long = Math.max(WORDS, NUMBER + widest(items, SIZES.item));
    const least = HEAD + FOOT + Math.max(size * ROW, items.length * THIN);
    const room = roomFor(SIZES, (width) => (width < PANEL + long ? Infinity : least));
    const thin = Math.min(26, (room.height - HEAD - FOOT) / items.length);
    const strip = HEAD + (room.height - HEAD - FOOT - thin * items.length) / 2;
    const high = size * ROW;
    const top = HEAD + (room.height - HEAD - FOOT - high) / 2;
    const longest = Math.max(1, ...items.map((item) => item.length));
    const frame = { top: strip + first * thin, high: size * thin };
    return (
        <Enlarged room={room} className="viewport-of">
            <b style={{ left: 0, top: strip - 44 }}>
                {whole} <small>{items.length}</small>
            </b>
            <b style={{ left: PANEL, top: top - 48 }}>
                {part} <small>{size}</small>
            </b>
            <svg width={room.width} height={room.height} aria-hidden="true">
                <path d={`M${STRIP} ${frame.top}L${PANEL} ${top}V${top + high}L${STRIP} ${frame.top + frame.high}Z`} />
            </svg>
            {items.map((item, index) => (
                <i
                    key={index}
                    data-lit={index === at}
                    style={{
                        left: 14,
                        top: strip + index * thin + thin * 0.2,
                        height: thin * 0.6,
                        width: item.trim() ? 40 + (item.length / longest) * 340 : 8,
                    }}
                />
            ))}
            <div className="frame-on" style={{ top: frame.top, height: frame.high, width: STRIP }} />
            <div className="in-part" style={{ left: PANEL, top, height: high }}>
                {cursor !== undefined && (
                    <div className="cursor" style={{ top: (cursor - first) * ROW, height: ROW }} />
                )}
                {items.map(
                    (item, index) =>
                        index > first - 1 &&
                        index < first + size && (
                            <div key={index} className="row" style={{ top: (index - first) * ROW, height: ROW }}>
                                <span>{index}</span>
                                {item}
                            </div>
                        ),
                )}
            </div>
            <p style={{ left: PANEL, top: top + high + 14 }}>
                {said.adds && said.at !== undefined ? (
                    <>
                        begins at <b>{said.from}</b> + place <b>{said.at - said.from}</b> in it = <b>{said.at}</b> of
                        the whole
                    </>
                ) : (
                    <>
                        <b>{said.from}</b> to <b>{said.from + size - 1}</b>, of {items.length}
                    </>
                )}
            </p>
        </Enlarged>
    );
}
