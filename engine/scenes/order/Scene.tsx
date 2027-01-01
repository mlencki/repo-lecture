import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { rise } from '../parts/motion.ts';
import { Press } from '../parts/Press.tsx';
import './order.css';
import { shuffled } from '../parts/shuffle.ts';

/**
 * A press puts a step in the next place, and a press on the last one placed takes it back. Judged at "Check the
 * order"; then the places show the solution.
 */
export function Scene(props: SceneProps<'order'>) {
    const { scene, time, reply, onReply } = props;
    const { steps } = scene;
    // The numbers of the steps, counted from 1 in the right order, as the viewer placed them.
    const placed = Array.isArray(reply) ? (reply as number[]) : [];
    const { open, shown, from } = answering(props);
    return (
        <div className="order">
            <div className="posed">
                <h2>{scene.question}</h2>
                {/* Before the steps for whoever goes through the page by keyboard: the way on comes first. */}
                {open && placed.length === steps.length && (
                    <button
                        type="button"
                        className="onward"
                        onClick={() =>
                            onReply?.(
                                placed,
                                placed.every((step, index) => step === index + 1),
                            )
                        }
                    >
                        Check the order
                    </button>
                )}
            </div>
            <div className="columns">
                <ol>
                    {shuffled(steps).map((index) => {
                        const at = placed.indexOf(index + 1) + 1;
                        // A step that has its place steps back; so do all of them when the answer is only shown.
                        const asked = at ? 0.4 : 1;
                        const answered = at ? 1 : 1 - 0.6 * shown;
                        return (
                            <li key={index}>
                                <Press
                                    press={open && !at ? () => onReply?.([...placed, index + 1]) : undefined}
                                    className="card"
                                    data-placed={at > 0}
                                    data-wrong={!open && at > 0 && at !== index + 1}
                                    style={{ opacity: open ? asked : answered }}
                                >
                                    <span className="place">{at || ''}</span>
                                    <span className="words">{steps[index]}</span>
                                </Press>
                            </li>
                        );
                    })}
                </ol>
                <ol>
                    {steps.map((step, index) => {
                        // While the viewer answers, a place holds what they put there; with the answer, the step that belongs there.
                        const held = open ? steps[placed[index] - 1] : step;
                        const last = open && index === placed.length - 1;
                        const comes = onReply ? undefined : rise(time, from + 0.12 * index);
                        return (
                            <li key={index}>
                                <Press
                                    press={last ? () => onReply?.(placed.slice(0, -1)) : undefined}
                                    label={`Undo: ${held}`}
                                    className="slot"
                                    data-empty={held === undefined}
                                    data-lit={!open && shown > 0}
                                >
                                    {!open && <span className="light" style={{ opacity: shown }} />}
                                    <span className="place">{index + 1}</span>
                                    {held !== undefined && (
                                        <span className="words" style={comes}>
                                            {held}
                                        </span>
                                    )}
                                    {last && <span className="undo">undo</span>}
                                </Press>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </div>
    );
}
