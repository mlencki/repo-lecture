import { panel, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { answering } from '../parts/exercise.ts';
import { arrive } from '../parts/motion.ts';
import { Task } from '../parts/Task.tsx';
import './spot.css';
import { meta } from './schema.ts';

/** The lines of an excerpt as they are said: "Line 7", "Lines 7 and 8", "Lines 7 to 9". */
const named = ([first, last]: [number, number]) =>
    first === last ? `Line ${first}` : `Lines ${first} ${last - first === 1 ? 'and' : 'to'} ${last}`;

/** Over every line of the excerpt lies a button. A wrong press stays crossed, and the light goes to the solution. */
export function Scene(props: SceneProps<'spot'>) {
    const { scene, segment, film, time, reply, onReply } = props;
    const { open, shown, after } = answering(props);
    const { lines } = film.code[scene.file];
    const width = WIDTH.withPath;
    const { rowTop, row } = panel(scene.lines, lines, width);
    const [first, last] = scene.lines;
    const [from, to] = scene.answer;
    const isRight = (line: number) => line >= from && line <= to;
    const missed = typeof reply === 'number' && !isRight(reply) ? reply : undefined;
    // The panel has a border of 1 px, and the light in it stands 14 px from either side.
    const place = (line: number) => ({ top: rowTop(line) + 1, height: row, width: width - 30 });
    // Until the answer the whole excerpt is lit; then the light travels to the right lines and the others dim.
    const block = { lines, width, window: scene.lines };
    return (
        <div className="spot">
            {shown > 0 ? (
                <CodeBlock excerpt={{ file: scene.file, lines: scene.answer }} was={scene} move={shown} {...block} />
            ) : (
                <CodeBlock excerpt={scene} move={arrive(segment, time)} {...block} />
            )}
            {open &&
                Array.from({ length: last - first + 1 }, (_, index) => first + index).map((line) => (
                    <button
                        type="button"
                        className="line"
                        key={line}
                        aria-label={`Line ${line}`}
                        style={place(line)}
                        onClick={() => onReply?.(line, isRight(line))}
                    />
                ))}
            {missed !== undefined && (
                <div className="line" data-wrong data-at={missed} style={place(missed)}>
                    <span aria-hidden="true">✕</span>
                </div>
            )}
            <Task kind={meta.question} question={scene.question} why={scene.why} after={after}>
                {/* One place for both: how to answer while the viewer may, then which lines it was. */}
                <p className="verdict" data-found={!open} style={open ? undefined : after}>
                    {open
                        ? 'Press a line of the code.'
                        : `${missed === undefined ? '' : `Not line ${missed}. `}${named(scene.answer)}`}
                </p>
            </Task>
        </div>
    );
}
