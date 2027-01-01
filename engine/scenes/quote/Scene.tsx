import type { SceneProps } from '../index.ts';
import { moment, rise } from '../parts/motion.ts';
import './quote.css';

export function Scene({ scene, segment, time }: SceneProps<'quote'>) {
    return (
        <div className="quote">
            <blockquote>{scene.text}</blockquote>
            <div className="from" style={rise(time, moment(segment, 0.4))}>
                <span className="origin">{scene.source}</span>
                {scene.about && <span className="file">{scene.about}</span>}
            </div>
        </div>
    );
}
