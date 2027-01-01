import { RATINGS } from '../../shared/course/words.ts';
import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { Options } from '../parts/Options.tsx';
import './rate.css';
import { meta } from './schema.ts';

const SAID = [
    'Clear: I could explain it to someone else',
    'More or less: I followed, but could not repeat it',
    'Not clear: I would like it explained again',
];

/** None of the three answers is wrong. In a video nobody is there to answer, so only the question is shown. */
export function Scene(props: SceneProps<'rate'>) {
    const { scene, reply, onReply } = props;
    const { open } = answering(props);
    const chosen = RATINGS.indexOf(reply as (typeof RATINGS)[number]) + 1;
    return (
        <div className="rate">
            <h2>{meta.question}</h2>
            {scene.about && <p className="topic">{scene.about}</p>}
            {onReply && (
                <Options
                    options={SAID}
                    lit={chosen}
                    shown={chosen ? 1 : 0}
                    onReply={open ? (option) => onReply(RATINGS[option - 1]) : undefined}
                />
            )}
        </div>
    );
}
