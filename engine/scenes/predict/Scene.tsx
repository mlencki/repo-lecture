import { WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { answering } from '../parts/exercise.ts';
import { arrive } from '../parts/motion.ts';
import { Options } from '../parts/Options.tsx';
import { Task } from '../parts/Task.tsx';
import { meta } from './schema.ts';

export function Scene(props: SceneProps<'predict'>) {
    const { scene, segment, film, time, reply, onReply } = props;
    const { open, shown, after } = answering(props);
    return (
        <div className="predict">
            <CodeBlock
                excerpt={scene}
                move={arrive(segment, time)}
                lines={film.code[scene.file].lines}
                width={WIDTH.withPath}
            />
            <Task kind={meta.question} question={scene.given} why={scene.why} after={after}>
                <Options
                    options={scene.outcomes}
                    lit={scene.answer}
                    shown={shown}
                    reply={reply}
                    onReply={open ? (outcome) => onReply?.(outcome, outcome === scene.answer) : undefined}
                    look="beside"
                />
            </Task>
        </div>
    );
}
