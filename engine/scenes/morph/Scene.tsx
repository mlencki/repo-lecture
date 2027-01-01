import type { Film, FilmSegment, Token } from '../../shared/lesson/film.ts';
import { FOOT, HEAD, heightOf, lengthOf, rowFor, sizeFor, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { FileBar, Pieces, rowStyle } from '../parts/CodeBlock.tsx';
import { continued } from '../parts/continued.ts';
import { between, progress } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { ADVANCE } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import '../parts/code.css';
import './morph.css';

const NOTE = 76;

type Line = { tokens: Token[]; index: number; text: string; indent: number };

const linesOf = (step: Token[][]): Line[] =>
    step.flatMap((tokens, index) => {
        const text = tokens.map((token) => token.text).join('');
        return text.trim() ? [{ tokens, index, text, indent: text.length - text.trimStart().length }] : [];
    });

/** For each line of now the line it was: one written the same, or else one with the same words at another indent. */
function paired(now: Line[], old: Line[]): Map<Line, Line> {
    const pairs = new Map<Line, Line>();
    const left = new Set(old);
    for (const same of [(a: Line, b: Line) => a.text === b.text, (a: Line, b: Line) => a.text.trim() === b.text.trim()])
        for (const line of now) {
            const was = pairs.has(line) ? undefined : [...left].find((each) => same(line, each));
            if (was && left.delete(was)) pairs.set(line, was);
        }
    return pairs;
}

const codeOf = ({ file, lines }: SceneOf<'morph'>, { written }: FilmSegment, film: Film): Token[][] =>
    (lines ? film.code[file]?.lines.slice(lines[0] - 1, lines[1]) : written) ?? [];

export function Scene({ scene, segment, before, film, time }: SceneProps<'morph'>) {
    const written = codeOf(scene, segment, film);
    const step = continued(scene, before?.scene);
    const was = step && before && codeOf(step, before, film);
    const after = (from: number, to: number) => (was ? progress(time, segment.start + from, segment.start + to) : 1);
    const [gone, move, come] = [after(0, 0.35), after(0.3, 0.9), after(0.8, 1.3)];
    const [now, old] = [linesOf(written), linesOf(was ?? [])];
    const pairs = paired(now, old);
    const stay = new Set(pairs.values());
    const sizeOf = (lines: Token[][]) =>
        sizeFor(Math.max(1, ...lines.map(lengthOf)), WIDTH.alone, lines.length, ROOM.height - NOTE - HEAD - FOOT);
    const size = between(sizeOf(was ?? written), sizeOf(written), move);
    const row = rowFor(size);
    const height = heightOf(between(was?.length ?? written.length, written.length, move), size);
    const top = (ROOM.height - NOTE - height) / 2;
    return (
        <div className="morph">
            <div className="code" style={{ width: WIDTH.alone, height, top }}>
                <FileBar file={scene.lines ? scene.file : scene.title} width={WIDTH.alone} />
                {!scene.lines && <div className="draft">a step on the way, not in the repository</div>}
                {old
                    .filter((line) => !stay.has(line))
                    .map(({ tokens, index }) => (
                        <div
                            className="row"
                            key={`gone ${index}`}
                            data-gone
                            aria-hidden="true"
                            style={{ ...rowStyle(index * row, size), opacity: 1 - gone }}
                        >
                            <span className="number" />
                            <Pieces tokens={tokens} />
                        </div>
                    ))}
                {/* The numbers belong to the places and not to the lines: they stand still, those of empty lines too. */}
                {scene.lines &&
                    written.map((_, index) => (
                        <div
                            className="row"
                            key={`number ${index}`}
                            data-numbers
                            style={{ ...rowStyle(index * row, size), opacity: move }}
                        >
                            <span className="number">{(scene.lines?.[0] ?? 1) + index}</span>
                        </div>
                    ))}
                {now.map((line) => {
                    const { tokens, index, indent } = line;
                    const from = pairs.get(line);
                    const fresh = was !== undefined && !from;
                    const aside = from ? (from.indent - indent) * size * ADVANCE * (1 - move) : 0;
                    return (
                        <div
                            className="row"
                            key={index}
                            data-fresh={fresh}
                            style={{
                                ...rowStyle(between(from?.index ?? index, index, move) * row, size),
                                opacity: fresh ? come : 1,
                                transform: `translateX(${aside}px)`,
                            }}
                        >
                            {fresh && <i />}
                            <span className="number" />
                            <Pieces tokens={tokens} />
                        </div>
                    );
                })}
            </div>
            {scene.note && <p style={{ top: top + height + 24, opacity: come }}>{scene.note}</p>}
        </div>
    );
}
