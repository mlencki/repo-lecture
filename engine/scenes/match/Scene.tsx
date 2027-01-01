import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { between } from '../parts/motion.ts';
import { Press } from '../parts/Press.tsx';
import { shuffled } from '../parts/shuffle.ts';
import './match.css';

/** How far the top of one row is from the top of the next: the height of a card and the gap under it. */
const ROW = 96;

function helpOf({ all, picked }: { all: boolean; picked?: number }): string {
    if (all) return 'All are joined: check them, or undo a pair.';
    return picked ? 'Now press what it belongs to.' : 'Press an item on the left, then what belongs to it.';
}

/** What the viewer joined so far, the left to the right, both by the number of their pair; and the left item they pressed last. */
type Reply = { joined: Record<number, number>; picked?: number };

/**
 * A press on an item, then on its other half, joins them; a press on a joined half undoes the pair. Judged at "Check
 * the pairs"; then each right half goes to its row.
 */
export function Scene(props: SceneProps<'match'>) {
    const { scene, reply, onReply } = props;
    const { pairs } = scene;
    const { joined, picked } = (reply ?? { joined: {} }) as Reply;
    const all = Object.keys(joined).length === pairs.length;
    const { open, shown } = answering(props);
    const leftOf = (right: number) => Number(Object.keys(joined).find((left) => joined[Number(left)] === right) ?? 0);
    const good = pairs.filter((_, index) => joined[index + 1] === index + 1).length;
    function undo(left: number) {
        const { [left]: _taken, ...others } = joined;
        onReply?.({ joined: others });
    }
    /** What a press on a right half does: it joins the item that waits, or, when none does, undoes its pair. */
    function pressOf(right: number, left: number): (() => void) | undefined {
        if (!open) return undefined;
        if (!picked) return left ? () => undo(left) : undefined;
        return left ? undefined : () => onReply?.({ joined: { ...joined, [picked]: right } });
    }
    const mixed = shuffled(pairs.map((pair) => pair.right));
    // With the whole answer shown the right halves stand in the order of their pairs, for whoever reads the page aloud too.
    const drawn = shown === 1 ? pairs.map((_, index) => index) : mixed;
    return (
        <div className="match">
            <div className="posed">
                <h2>{scene.question}</h2>
                {/* Before the items for whoever goes through the page by keyboard: the way on comes first. */}
                {open && all && (
                    <button
                        type="button"
                        className="onward"
                        onClick={() => onReply?.({ joined }, good === pairs.length)}
                    >
                        Check the pairs
                    </button>
                )}
            </div>
            {onReply && (
                <p className="how" data-judged={!open && all}>
                    {open ? helpOf({ all, picked }) : all && `${good} of ${pairs.length} pairs right`}
                </p>
            )}
            <div className="columns" style={{ height: pairs.length * ROW - 12 }}>
                {pairs.map((pair, index) => {
                    const number = index + 1;
                    return (
                        <Press
                            // An item pressed by mistake is put down by a second press, or left for another.
                            press={
                                open && !joined[number]
                                    ? () => onReply?.({ joined, picked: picked === number ? undefined : number })
                                    : undefined
                            }
                            label={pair.left}
                            className="left"
                            key={pair.left}
                            data-picked={open && picked === number}
                            data-joined={open && !!joined[number]}
                            style={{ top: index * ROW }}
                        >
                            <span className="place">{number}</span>
                            <span className="words">{pair.left}</span>
                        </Press>
                    );
                })}
                {drawn.map((index) => (
                    <RightHalf
                        key={pairs[index].right}
                        words={pairs[index].right}
                        number={index + 1}
                        left={leftOf(index + 1)}
                        press={pressOf(index + 1, leftOf(index + 1))}
                        top={between(mixed.indexOf(index), index, shown) * ROW}
                        {...{ open, all, shown }}
                    />
                ))}
            </div>
        </div>
    );
}

/** A right half: while the viewer may, with the item it is joined to; then with the number of its own pair, lit. */
function RightHalf({
    words,
    number,
    left,
    press,
    top,
    open,
    all,
    shown,
}: {
    words: string;
    number: number;
    left: number;
    press?: () => void;
    top: number;
    open: boolean;
    all: boolean;
    shown: number;
}) {
    const isJoined = left > 0;
    return (
        <Press
            press={press}
            label={isJoined ? `Undo: ${words}` : words}
            className="right"
            data-joined={open && isJoined}
            data-lit={!open && shown > 0}
            data-wrong={!open && isJoined && left !== number}
            style={{ top }}
        >
            {!open && <span className="light" style={{ opacity: shown }} />}
            {/* Answered on the page, every row keeps the room for the item it was wrongly joined to: the texts stay in line. */}
            {!open && all && <span className="was">{left !== number && left}</span>}
            <span className="place" style={open ? undefined : { opacity: shown }}>
                {open ? left || '' : number}
            </span>
            <span className="words">{words}</span>
            {press && isJoined && <span className="undo">undo</span>}
        </Press>
    );
}
