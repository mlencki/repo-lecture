import { diffRows, HEAD, heightOf, lengthOf, rowFor, sizeFor, spaced, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { FileBar, Row, rowStyle } from '../parts/CodeBlock.tsx';
import { dimmed, moment, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { columns } from '../parts/text.ts';
import '../parts/code.css';
import './diff.css';

/**
 * It starts as the code before; a third through the voice the old lines are struck and the new ones open up under
 * them.
 */
export function Scene({ scene, segment, film, time }: SceneProps<'diff'>) {
    const { lines } = film.code[scene.file];
    const [first, last] = scene.lines;
    const added = last - first + 1;
    const [start, end] = diffRows(scene.lines, scene.before.length, lines.length);
    const above = first - start;
    const before = scene.before.map(spaced);
    const open = since(time, moment(segment, 0.35), 0.6);
    const fontSize = sizeFor(
        Math.max(...before.map(columns), ...lines.slice(start - 1, end).map(lengthOf)),
        WIDTH.alone,
        above + before.length + end - first + 1,
    );
    const high = rowFor(fontSize);
    // How many rows stand above the rest of the file: the rows under the change move down as it opens.
    const down = above + before.length + added * open;
    const height = heightOf(down + end - last, fontSize);
    const row = (line: number, top: number, kind: 'same' | 'added', opacity: number) => (
        <Row key={line} line={line} tokens={lines[line - 1]} top={top} size={fontSize} kind={kind} opacity={opacity}>
            {kind === 'added' && <span className="symbol">+</span>}
        </Row>
    );
    return (
        <div className="diff">
            <div className="code" style={{ width: WIDTH.alone, height, top: (ROOM.height - height) / 2 }}>
                <FileBar file={scene.file} width={WIDTH.alone} />
                <div
                    className="light"
                    style={{ top: HEAD + (above + before.length) * high, height: added * open * high, opacity: open }}
                />
                {Array.from({ length: above }, (_, index) =>
                    row(start + index, index * high, 'same', dimmed(0.3, 1 - open)),
                )}
                {before.map((line, index) => (
                    <div
                        className="row"
                        key={`before ${index}`}
                        data-kind="removed"
                        style={rowStyle((above + index) * high, fontSize)}
                    >
                        <span className="symbol" style={{ opacity: open }}>
                            −
                        </span>
                        <span className="number" />
                        {/* The stroke goes through the words and not through the indentation before them. */}
                        <span className="text" style={{ opacity: 1 - 0.45 * open }}>
                            {line.slice(0, line.length - line.trimStart().length)}
                            <span data-struck={open >= 0.5}>{line.trimStart()}</span>
                        </span>
                    </div>
                ))}
                {/* An added line is seen once the room for it has opened. */}
                {Array.from({ length: added }, (_, index) =>
                    row(
                        first + index,
                        (above + before.length + index) * high,
                        'added',
                        Math.min(1, Math.max(0, added * open - index)),
                    ),
                )}
                {Array.from({ length: end - last }, (_, index) =>
                    row(last + 1 + index, (down + index) * high, 'same', dimmed(0.3, 1 - open)),
                )}
            </div>
        </div>
    );
}
