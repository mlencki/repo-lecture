import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { Graph } from '../parts/Graph.tsx';
import { arrive } from '../parts/motion.ts';

export function Scene({ scene, segment, before, time }: SceneProps<'state'>) {
    const was = sameBut(scene, before?.scene, 'at')?.at;
    return (
        <Graph
            nodes={scene.states}
            links={scene.moves}
            shape="pill"
            at={scene.at}
            was={was}
            move={arrive(segment, time)}
        />
    );
}
