import { useMemo } from 'react';
import type { Token } from '../../shared/lesson/film.ts';
import { HEAD as BAR, lengthOf, rowFor, sizeFor, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { Row } from '../parts/CodeBlock.tsx';
import { markDifferences } from '../parts/differences.ts';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import '../parts/code.css';
import './copies.css';

const ABOVE = { several: 34, one: 10 };
const HEAD = 64;

function cut(tokens: Token[], differs: boolean[]): { text: string; kind: Token['kind']; differs: boolean }[] {
    let place = 0;
    return tokens.flatMap(({ text, kind }) => {
        const out: { text: string; kind: Token['kind']; differs: boolean }[] = [];
        for (const letter of text) {
            const now = differs[place] ?? false;
            place += letter.length;
            const last = out.at(-1);
            if (last?.differs === now) last.text += letter;
            else out.push({ text: letter, kind, differs: now });
        }
        return out;
    });
}

export function Scene({ scene, segment, before, film, time }: SceneProps<'copies'>) {
    const { rows, copies, total } = scene;
    const { drawn } = pointing({ scene, segment, before, time }, copies.length);
    const lines = copies.map(({ file, line }) => film.code[file].lines.slice(line - 1, line - 1 + rows));
    // What differs depends on the lines alone: it is worked out once.
    const pieces = useMemo(() => {
        const all = copies.map(({ file, line }) => film.code[file].lines.slice(line - 1, line - 1 + rows));
        const marks = Array.from({ length: rows }, (_, row) =>
            markDifferences(all.map((copy) => copy[row].map((token) => token.text).join(''))),
        );
        return all.map((copy, index) => copy.map((tokens, row) => cut(tokens, marks[row][index])));
    }, [copies, rows, film]);
    // Where each copy is from stands over it only when they are not all from one file.
    const one = copies.every((copy) => copy.file === copies[0].file);
    const above = one ? ABOVE.one : ABOVE.several;
    const free = ROOM.height - HEAD - copies.length * (above + 16);
    const size = sizeFor(Math.max(0, ...lines.flat().map(lengthOf)), WIDTH.alone, copies.length * rows, free);
    const high = rowFor(size);
    const each = above + rows * high + 16;
    const height = HEAD + copies.length * each;
    const come = copies.filter((_, index) => drawn(index).come.opacity > 0.5).length;
    const count = total ? `${come} of ${total} copies` : `${come} ${come === 1 ? 'copy' : 'copies'}`;
    // Before the last copy has come nobody can see that a piece differs.
    const isWhole = come === copies.length;
    return (
        <div className="copies" style={{ top: (ROOM.height - height) / 2, height }}>
            <div className="eyebrow" style={{ opacity: come && 1 }}>
                {count} {one && `in ${copies[0].file}`} {isWhole && '· lit: what differs'}
            </div>
            {copies.map((copy, index) => {
                const pointed = drawn(index);
                return (
                    <div
                        className="code"
                        key={index}
                        data-lit={pointed.lit}
                        style={{
                            top: HEAD + index * each,
                            height: each - 8,
                            width: WIDTH.alone,
                            transform: pointed.come.transform,
                            opacity: emphasis(pointed),
                        }}
                    >
                        {!one && <span className="from">{copy.file}</span>}
                        {pieces[index].map((line, row) => {
                            const number = copy.line + row;
                            return (
                                // The room for the name of the file is less than the bar of a panel, which a row keeps clear.
                                <div
                                    key={number}
                                    className="line"
                                    style={{ top: above + row * high - BAR, height: BAR + high }}
                                >
                                    <Row line={number} tokens={[]} top={0} size={size}>
                                        <span className="number same">{number}</span>
                                        {line.map((piece, place) => (
                                            <span
                                                key={place}
                                                className={`is-${piece.kind}`}
                                                data-differs={isWhole ? piece.differs : undefined}
                                            >
                                                {piece.text}
                                            </span>
                                        ))}
                                    </Row>
                                </div>
                            );
                        })}
                    </div>
                );
            })}
        </div>
    );
}
