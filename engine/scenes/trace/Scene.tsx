import { WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { arrive } from '../parts/motion.ts';
import { Trace } from '../parts/Trace.tsx';

export function Scene({ scene, segment, before, film, time }: SceneProps<'trace'>) {
    const was = continued(scene, before?.scene);
    return (
        <Trace
            file={scene.file}
            window={scene.lines}
            steps={scene.steps}
            at={scene.at}
            wasLine={was?.steps[was.at - 1].line}
            move={arrive(segment, time)}
            code={film.code[scene.file].lines}
            width={WIDTH.withPath}
        />
    );
}
