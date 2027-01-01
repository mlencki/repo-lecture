import type { SceneProps } from '../index.ts';
import { moment, rise } from '../parts/motion.ts';
import './title.css';

export function Scene({ scene, segment, film, time }: SceneProps<'title'>) {
    const each = 1 / (scene.points.length + 1);
    return (
        <div className="title">
            <div className="module">{film.module}</div>
            <h1>{scene.heading ?? film.title}</h1>
            <ul>
                {scene.points.map((point, index) => (
                    <li key={index} style={rise(time, moment(segment, (index + 0.5) * each))}>
                        {point}
                    </li>
                ))}
            </ul>
        </div>
    );
}
