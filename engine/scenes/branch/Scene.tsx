import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { Graph } from '../parts/Graph.tsx';
import { Options } from '../parts/Options.tsx';
import { Press } from '../parts/Press.tsx';
import { Task } from '../parts/Task.tsx';
import './branch.css';
import { meta, ROOM } from './schema.ts';

/** The end the viewer chose for the asked case, when they chose; and the case whose way is lit, counted from 1. */
type Reply = { chose?: number; see: number };

const PACE = 0.3;

/**
 * A flow whose cases take different ways. Once the asked case is answered, the reply also says whose way is looked
 * at.
 */
export function Scene(props: SceneProps<'branch'>) {
    const { scene, time, reply, onReply } = props;
    const { nodes, cases, asks: asked } = scene;
    const { open, shown, after, from } = answering(props);
    const { chose, see } = (reply ?? { see: asked }) as Reply;
    const { path } = cases[see - 1];
    const ends = cases.map((each) => nodes.find((node) => node.id === each.path.at(-1))?.label ?? '');
    // Asked by a viewer the whole way is lit at once; by itself the light runs along it.
    const byViewer = open ? 0 : path.length;
    const wayShown = onReply ? byViewer : Math.max(0, (time - from) / PACE);
    return (
        <div className="branch">
            <Graph
                nodes={nodes}
                links={scene.arrows}
                shape="box"
                room={ROOM}
                move={1}
                path={{ nodes: path, shown: wayShown }}
            />
            <Task
                kind={meta.question}
                question={`${cases[asked - 1].name}: where does it end?`}
                why={scene.why}
                after={after}
                under={
                    // On the page the room of the cases is kept from the start, so that nothing moves when they come.
                    onReply && (
                        <div className="ways" style={open ? { visibility: 'hidden' } : undefined}>
                            <span>The way of</span>
                            {cases.map((each, index) => (
                                <Press
                                    press={
                                        open || index + 1 === see ? undefined : () => onReply({ chose, see: index + 1 })
                                    }
                                    className="way"
                                    key={each.name}
                                    data-current={index + 1 === see}
                                >
                                    {each.name}
                                </Press>
                            ))}
                        </div>
                    )
                }
            >
                <Options
                    options={ends}
                    lit={asked}
                    shown={shown}
                    reply={chose}
                    onReply={open ? (end) => onReply?.({ chose: end, see: asked }, end === asked) : undefined}
                    look="beside"
                />
            </Task>
        </div>
    );
}
