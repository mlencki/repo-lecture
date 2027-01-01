import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { Options } from '../parts/Options.tsx';
import './quiz.css';

/** In a video the solution is lit when the question has been said. */
export function Scene(props: SceneProps<'quiz'>) {
    const { scene, reply, onReply } = props;
    const { open, shown, after } = answering(props);
    return (
        <div className="quiz">
            <h2>{scene.question}</h2>
            <Options
                options={scene.options}
                lit={scene.answer}
                shown={shown}
                reply={reply}
                onReply={open ? (option) => onReply?.(option, option === scene.answer) : undefined}
            />
            {scene.why && (
                <p className="why" style={after}>
                    {scene.why}
                </p>
            )}
        </div>
    );
}
