import type { SceneProps } from '../index.ts';
import { findCommonPieces } from '../parts/differences.ts';
import { between, moment, withinVoice } from '../parts/motion.ts';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { ADVANCE, columns } from '../parts/text.ts';
import './sieve.css';

const HEAD = 96;
const ROW = 104;
const SIZE = 38;
const GATE = 720;
const OUT = 830;
const WHY = 1310;
/** The share of its time in which an item stands before the gate. */
const SEEN = 0.2;

export function Scene({ scene, segment, before, time }: SceneProps<'sieve'>) {
    const { rule, items } = scene;
    const { drawn, stood } = pointing({ scene, segment, before, time }, items.length);
    const height = HEAD + items.length * ROW;
    const top = (ROOM.height - height) / 2;
    const letter = SIZE * ADVANCE;
    return (
        <div className="sieve" style={{ top, height, fontSize: SIZE }}>
            <div className="rule" style={{ left: GATE - 340, width: 680 }}>
                {rule}
            </div>
            {items.map((item, index) => {
                const pointed = drawn(index);
                const from = scene.at === undefined ? moment(segment, (index + SEEN) / items.length) : segment.voice;
                const move = stood ? 1 : withinVoice(segment, time, from, 0.9);
                const letters = [...item.in];
                const stays = findCommonPieces(letters, [...(item.out ?? '')]);
                const long = columns(item.in) * letter;
                // Before the gate it ends well clear of it; what does not pass stops there.
                const start = GATE - 70 - long;
                let place = 0;
                let after = 0;
                return (
                    <div
                        key={index}
                        className="item"
                        data-lit={pointed.lit}
                        style={{ top: HEAD + index * ROW, height: ROW - 12, opacity: emphasis(pointed) }}
                    >
                        {/* The word as it came stays behind faintly, so that what is gone can be seen in its place. */}
                        <span className="letter was" style={{ left: start, opacity: 0.35 * move }}>
                            {item.in}
                        </span>
                        {letters.map((each, number) => {
                            const now = place;
                            place += columns(each);
                            const passes = item.out !== undefined && stays[number];
                            const goal = OUT + after * letter;
                            if (passes) after += columns(each);
                            return (
                                <span
                                    key={now}
                                    className="letter"
                                    data-lost={!passes && move > 0.5}
                                    style={{
                                        left: between(start + now * letter, passes ? goal : start + now * letter, move),
                                    }}
                                >
                                    {each}
                                </span>
                            );
                        })}
                        {/* What comes out may have something that did not go in: then it is written whole, over the letters. */}
                        {item.out !== undefined && stays.filter(Boolean).length !== [...item.out].length && (
                            <span className="letter entire" style={{ left: OUT, opacity: move }}>
                                {item.out}
                            </span>
                        )}
                        {item.out === undefined && (
                            <span className="letter stop" style={{ left: OUT, opacity: move }}>
                                does not pass
                            </span>
                        )}
                        {item.why && (
                            <span className="why" style={{ left: WHY, opacity: move }}>
                                {item.why}
                            </span>
                        )}
                    </div>
                );
            })}
            <div className="gate" style={{ left: GATE - 5, top: HEAD - 14, height: height - HEAD + 14 }} />
        </div>
    );
}
