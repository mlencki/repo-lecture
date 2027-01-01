import { WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { moment, since } from '../parts/motion.ts';
import { Trace } from '../parts/Trace.tsx';
import './walk.css';

/**
 * The reply is the step the viewer is at; reaching the last one finishes the exercise, and they can still walk back.
 * In a video the steps follow one another, each for an equal share of the voice.
 */
export function Scene(props: SceneProps<'walk'>) {
    const { scene, segment, film, time, reply, onReply } = props;
    const last = scene.steps.length;
    const { open } = answering(props);
    const pressed = typeof reply === 'number' ? reply : 1;
    const played = 1 + Math.floor(((time - segment.voice) / segment.spoken) * last);
    const now = onReply ? pressed : Math.min(last, Math.max(1, played));
    const began = now === 1 ? segment.start : moment(segment, (now - 1) / last);
    return (
        <div className="walk">
            <Trace
                file={scene.file}
                window={scene.lines}
                steps={scene.steps}
                at={now}
                // A press is answered at once; by itself the light travels from the step before.
                wasLine={onReply || now === 1 ? undefined : scene.steps[now - 2].line}
                move={onReply ? 1 : since(time, began)}
                code={film.code[scene.file].lines}
                width={WIDTH.withPath}
                under={
                    <div className="pace">
                        <span className="step">
                            Step {now} of {last}
                        </span>
                        {onReply && now < last && (
                            <button
                                type="button"
                                className="next"
                                onClick={() => onReply(now + 1, open && now + 1 === last ? null : undefined)}
                            >
                                Next step
                            </button>
                        )}
                        {onReply && now > 1 && (
                            <button type="button" onClick={() => onReply(now - 1)}>
                                Back
                            </button>
                        )}
                    </div>
                }
            />
        </div>
    );
}
