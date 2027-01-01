import type { ReactNode } from 'react';
import type { Token } from '../../shared/lesson/film.ts';
import { HEAD, panel, RIGHT, ROWS, rowFor } from '../code/layout.ts';
import { between, dimmed } from './motion.ts';
import { ADVANCE } from './text.ts';
import './code.css';

type Excerpt = { file: string; lines: [number, number] };
type Badge = { line: number; label: string; shown: number };

export function Pieces({ tokens }: { tokens: Token[] }) {
    return tokens.map((token, place) => (
        <span key={place} className={`is-${token.kind}`}>
            {token.text}
        </span>
    ));
}

/** The bar at the top of a panel of code of this width, with the name of the file: of a path too long for it, the end. */
export function FileBar({ file, width }: { file: string; width: number }) {
    // The name is set at 24 px, as far from either side of the panel as a line of code is from its end.
    const room = Math.floor((width - 2 * RIGHT) / (24 * ADVANCE));
    return <div className="file">{file.length > room ? `…${file.slice(1 - room)}` : file}</div>;
}

export function rowStyle(top: number, size: number) {
    const height = rowFor(size);
    return { top: HEAD + top, height, fontSize: size, lineHeight: `${height}px` };
}

/**
 * A row of a panel, `top` under the bar. Its children stand before the number: the badge of a note, the sign of a
 * diff.
 */
export function Row({
    line,
    tokens,
    top,
    size,
    opacity,
    lit,
    kind,
    children,
}: {
    line: number;
    tokens: Token[];
    top: number;
    size: number;
    opacity?: number;
    lit?: boolean;
    kind?: string;
    children?: ReactNode;
}) {
    return (
        <div
            className="row"
            data-line={line}
            data-lit={lit}
            data-kind={kind}
            style={{ ...rowStyle(top, size), opacity }}
        >
            {children}
            <span className="number">{line}</span>
            <Pieces tokens={tokens} />
        </div>
    );
}

/**
 * A file with an excerpt lit. The light comes from `was`, as far as `move` (0 to 1). `window` decides which lines are
 * shown, so that they stay in place while the light moves among them.
 */
export function CodeBlock({
    excerpt,
    was,
    move,
    lines,
    width,
    badges = [],
    window = excerpt.lines,
}: {
    excerpt: Excerpt;
    was?: Excerpt;
    move: number;
    lines: Token[][];
    width: number;
    badges?: Badge[];
    window?: [number, number];
}) {
    const [first, last] = excerpt.lines;
    const { start, shown, size, row, height, top } = panel(window, lines, width);
    // From lines that are not shown the light would come in across the bar: it comes up in place.
    const near = was && was.lines[0] >= start && was.lines[1] < start + ROWS ? was : undefined;
    const [wasFirst, wasLast] = near?.lines ?? excerpt.lines;
    const from = between(wasFirst, first, move);
    const to = between(wasLast, last, move);
    return (
        <div className="code" style={{ width, height, top }}>
            <FileBar file={excerpt.file} width={width} />
            <div
                className="light"
                data-light
                style={{ top: HEAD + (from - start) * row, height: (to - from + 1) * row, opacity: near ? 1 : move }}
            />
            {shown.map((tokens, index) => {
                const line = start + index;
                const lit = line >= first && line <= last;
                const wasLit = near !== undefined && line >= wasFirst && line <= wasLast;
                const strength = between(Number(wasLit), Number(lit), move);
                return (
                    <Row
                        key={line}
                        line={line}
                        tokens={tokens}
                        top={index * row}
                        size={size}
                        opacity={dimmed(0.3, strength)}
                        lit={lit}
                    >
                        {badges.map(
                            (badge) =>
                                badge.line === line && (
                                    <span className="badge" key={badge.label} style={{ opacity: badge.shown }}>
                                        {badge.label}
                                    </span>
                                ),
                        )}
                    </Row>
                );
            })}
        </div>
    );
}
