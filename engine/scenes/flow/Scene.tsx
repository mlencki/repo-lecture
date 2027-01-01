import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { Graph } from '../parts/Graph.tsx';
import { arrive } from '../parts/motion.ts';
import { shapeOf } from './schema.ts';

export function Scene({ scene, segment, before, time }: SceneProps<'flow'>) {
    const flow = continued(scene, before?.scene);
    return (
        <Graph
            nodes={scene.nodes}
            links={scene.arrows}
            shape={shapeOf(scene.nodes)}
            back={scene.back}
            frames={scene.inside}
            wasNodes={flow?.nodes}
            at={scene.at}
            was={flow?.at}
            shown={scene.shown}
            wasShown={flow && (flow.shown ?? flow.nodes.length)}
            move={arrive(segment, time)}
        />
    );
}
