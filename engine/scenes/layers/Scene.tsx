import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { dimmed } from '../parts/motion.ts';
import { pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widthOf } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './layers.css';

const SIZES = {
    name: { size: 28, line: 38, weight: 600 },
    note: { size: 23, line: 32 },
    thing: { size: 22, line: 42, mono: true },
    layer: 124,
} satisfies Sizes;
const GAP = 16;

const widthOfLayer = ({ name, note = '', inside = [] }: SceneOf<'layers'>['layers'][number]) =>
    Math.max(widthOf(name, SIZES.name), widthOf(note, SIZES.note)) +
    inside.reduce((sum, thing) => sum + widthOf(thing, SIZES.thing) + 48, 0) +
    90;

/** They come in turn with the voice, or all stand there with the one we are in lit. */
export function Scene({ scene, segment, before, time }: SceneProps<'layers'>) {
    const count = scene.layers.length;
    const { drawn } = pointing({ scene, segment, before, time }, count);
    const least = Math.max(...scene.layers.map(widthOfLayer));
    const room = roomFor(SIZES, (width) => (width < least ? Infinity : count * (SIZES.layer + GAP) - GAP));
    return (
        <Enlarged room={room} className="layers">
            {scene.layers.map((layer, index) => {
                const { come, strength, light, lit } = drawn(index);
                return (
                    <div
                        className="layer"
                        key={index}
                        data-current={lit}
                        style={{ top: room.top + index * (SIZES.layer + GAP), ...come }}
                    >
                        <span className="light" style={{ opacity: light }} />
                        <div className="words" style={{ opacity: dimmed(0.6, strength) }}>
                            <div className="name">{layer.name}</div>
                            {layer.note && <div className="note">{layer.note}</div>}
                        </div>
                        {layer.inside && (
                            <div className="inside">
                                {layer.inside.map((thing, place) => (
                                    <span key={place}>{thing}</span>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })}
        </Enlarged>
    );
}
