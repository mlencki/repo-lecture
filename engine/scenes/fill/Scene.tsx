import type { Token } from '../../shared/lesson/film.ts';
import { LEFT, panel, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { answering } from '../parts/exercise.ts';
import { arrive } from '../parts/motion.ts';
import { Options } from '../parts/Options.tsx';
import { Task } from '../parts/Task.tsx';
import './fill.css';
import { meta, pieceOf } from './schema.ts';

/** A line of code with spaces in place of `length` characters from `from`: the line keeps its width. */
function blanked(tokens: Token[], from: number, length: number): Token[] {
    let seen = 0;
    return tokens.map((token) => {
        const start = seen;
        seen += token.text.length;
        // The part of this piece that lies in the gap, counted as the line counts its characters.
        const [first, end] = [Math.max(0, from - start), Math.min(token.text.length, from + length - start)];
        return first < end
            ? { ...token, text: token.text.slice(0, first) + ' '.repeat(end - first) + token.text.slice(end) }
            : token;
    });
}

/**
 * Code with a piece left out. It is drawn without the piece, so the page does not hold the answer before it is given.
 */
export function Scene(props: SceneProps<'fill'>) {
    const { scene, segment, film, time, reply, onReply } = props;
    const { open, shown, after } = answering(props);
    const { lines } = film.code[scene.file];
    const width = WIDTH.withPath;
    const { rowTop, row, size } = panel(scene.lines, lines, width);
    const piece = pieceOf(scene);
    // The check has shown that the piece stands in the line once.
    const text = lines[scene.line - 1].map((token) => token.text).join('');
    const column = text.indexOf(piece);
    return (
        <div className="fill">
            <CodeBlock
                excerpt={scene}
                move={arrive(segment, time)}
                lines={lines.map((tokens, index) =>
                    index === scene.line - 1 ? blanked(tokens, column, piece.length) : tokens,
                )}
                width={width}
            />
            {/* The line once more over itself, seen only in the gap: the browser sets it the same, so the frame
                lies where the piece stands. */}
            <div
                className="gap"
                style={{
                    top: rowTop(scene.line) + 1,
                    left: LEFT + 1,
                    fontSize: size,
                    lineHeight: `${row}px`,
                }}
            >
                <span className="before">{text.slice(0, column)}</span>
                <span className="piece" data-filled={shown > 0}>
                    <span style={{ opacity: shown || 1 }}>{shown > 0 ? piece : ' '.repeat(piece.length)}</span>
                </span>
            </div>
            <Task kind={`Line ${scene.line}`} question={meta.question} why={scene.why} after={after}>
                <Options
                    options={scene.options}
                    lit={scene.answer}
                    shown={shown}
                    reply={reply}
                    onReply={open ? (option) => onReply?.(option, option === scene.answer) : undefined}
                    look="code"
                />
            </Task>
        </div>
    );
}
