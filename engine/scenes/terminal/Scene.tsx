import { easeLinear } from 'd3-ease';
import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, progress, since, withinVoice } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest } from '../parts/text.ts';
import './terminal.css';

const [SIDES, HEAD] = [76, 120];
const SIZES = { line: { size: 24, line: 40, mono: true }, exit: { size: 24, line: 40, mono: true } } satisfies Sizes;
const ABOVE_EXIT = 8;

export function Scene({ scene, segment, time }: SceneProps<'terminal'>) {
    const typed = Math.ceil(scene.command.length * progress(time, segment.start, segment.start + 0.6, easeLinear));
    // The command has the first share of the voice to itself; each line of output and the exit status then have their own.
    const lines = scene.output.length + (scene.exit === undefined ? 0 : 1);
    const from = (index: number) => moment(segment, (index + 1) / (lines + 1));
    const words = widest([`$ ${scene.command}`, ...scene.output], SIZES.line);
    const height =
        HEAD +
        (scene.output.length + 1) * SIZES.line.line +
        (scene.exit === undefined ? 0 : ABOVE_EXIT + SIZES.exit.line);
    const room = roomFor(SIZES, (width) => (width < words + SIDES ? Infinity : height));
    return (
        <Enlarged room={room} className="terminal">
            <div className="box">
                <div className="eyebrow">Terminal</div>
                <div className="line command">
                    <b>$</b> <span className="text">{scene.command.slice(0, typed)}</span>
                </div>
                {scene.output.map((line, index) => (
                    <div className="line out" key={index} style={{ opacity: since(time, from(index), 0.3) }}>
                        {line}
                    </div>
                ))}
                {scene.exit !== undefined && (
                    <div
                        className="line exit"
                        style={{ opacity: withinVoice(segment, time, from(scene.output.length), 0.3) }}
                    >
                        exit status {scene.exit}
                    </div>
                )}
            </div>
        </Enlarged>
    );
}
