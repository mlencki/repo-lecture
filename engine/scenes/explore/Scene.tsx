import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { Graph } from '../parts/Graph.tsx';
import { moment, rise, since } from '../parts/motion.ts';
import './explore.css';
import { ROOM } from './schema.ts';

/** The boxes the viewer has opened, in the order they first did, and the one they are reading. */
type Reply = { seen: string[]; reading?: string };

/**
 * A flow with the text of the open box under it. "Go on" or the last box finishes it; the boxes can be read after
 * that too. In a video they open in the order given, each for an equal share of the voice.
 */
export function Scene(props: SceneProps<'explore'>) {
    const { scene, segment, time, reply, onReply } = props;
    const { nodes } = scene;
    const { seen, reading } = (reply ?? { seen: [] }) as Reply;
    const { open } = answering(props);
    const from = segment.voice;
    // The number of the box a video has open at this time, from 0; none before the first.
    const turn = Math.min(nodes.length - 1, Math.floor(((time - from) / segment.spoken) * nodes.length));
    const began = moment(segment, turn / nodes.length);
    /** The box whose text is under the graph: the one the viewer pressed last, or in a video the one whose turn it is. */
    const played = time < from ? undefined : nodes[turn].id;
    const read = onReply ? reading : played;
    const node = nodes.find((each) => each.id === read);
    function press(id: string) {
        const next = seen.includes(id) ? seen : [...seen, id];
        // The last box finishes the exercise; a box read after that only changes what is read.
        onReply?.({ seen: next, reading: id }, open && next.length === nodes.length ? null : undefined);
    }
    return (
        <div className="explore">
            {/* Before the graph for whoever goes through the page by keyboard: the way on comes first. */}
            <div className="reading" style={onReply ? undefined : rise(time, from)}>
                <div className="words" style={onReply ? undefined : { opacity: since(time, began) }}>
                    {node && (
                        <h3>
                            <b>{node.label}</b>
                            {node.note && <small>{node.note}</small>}
                        </h3>
                    )}
                    <p data-hint={!node}>{node ? node.text : 'Press a part to read what it is.'}</p>
                </div>
                {onReply && (
                    <div className="aside">
                        <span className="read">
                            {seen.length} of {nodes.length} read
                        </span>
                        {open && (
                            <button type="button" className="onward" onClick={() => onReply(reply ?? { seen }, null)}>
                                Go on
                            </button>
                        )}
                    </div>
                )}
            </div>
            <Graph
                nodes={nodes}
                links={scene.arrows}
                shape="box"
                room={ROOM}
                at={read}
                // By itself the mark travels from the box read before; a press is answered at once.
                was={onReply || turn < 1 ? undefined : nodes[turn - 1].id}
                move={onReply ? 1 : since(time, began)}
                press={onReply && ((id) => (id === reading ? undefined : () => press(id)))}
                seen={seen}
            />
        </div>
    );
}
