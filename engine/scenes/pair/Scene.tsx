import { FOOT, HEAD, heightOf, lengthOf, PAIR, rowFor, sizeFor } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { FileBar, Row } from '../parts/CodeBlock.tsx';
import { moment, rise, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import '../parts/code.css';
import './pair.css';

const LEGEND = 76;

export function Scene({ scene, segment, film, time }: SceneProps<'pair'>) {
    const sides = [scene.left, scene.right].map(({ file, lines: [first, last] }) => ({
        file,
        first,
        lines: film.code[file].lines.slice(first - 1, last),
    }));
    // One size for both panels: the eye goes from one to the other.
    const fontSize = sizeFor(
        Math.max(0, ...sides.flatMap((side) => side.lines.map(lengthOf))),
        PAIR.width,
        Math.max(...sides.map((side) => side.lines.length)),
        ROOM.height - LEGEND - HEAD - FOOT,
    );
    const row = rowFor(fontSize);
    const heights = sides.map((side) => heightOf(side.lines.length, fontSize));
    const top = (ROOM.height - Math.max(...heights) - LEGEND) / 2;
    const from = (index: number) => moment(segment, index / scene.links.length);
    const shown = (index: number) => since(time, from(index));
    const middle = (side: number, line: number) => top + HEAD + (line - sides[side].first + 0.5) * row;
    const lefts = [0, ROOM.width - PAIR.width];
    return (
        <div className="pair">
            {sides.map((side, place) => (
                <div
                    className="code"
                    key={place === 0 ? 'left' : 'right'}
                    data-side={place === 0 ? 'left' : 'right'}
                    style={{ left: lefts[place], top, width: PAIR.width, height: heights[place] }}
                >
                    <FileBar file={side.file} width={PAIR.width} />
                    {scene.links.map((link, index) => (
                        <div
                            className="light"
                            key={index}
                            style={{
                                top: HEAD + ((place === 0 ? link.from : link.to) - side.first) * row,
                                height: row,
                                opacity: shown(index),
                            }}
                        />
                    ))}
                    {side.lines.map((tokens, index) => {
                        const line = side.first + index;
                        const link = scene.links.findIndex((each) => (place === 0 ? each.from : each.to) === line);
                        return (
                            <Row key={line} line={line} tokens={tokens} top={index * row} size={fontSize}>
                                {link >= 0 && (
                                    <span className="badge" style={{ opacity: shown(link) }}>
                                        {link + 1}
                                    </span>
                                )}
                            </Row>
                        );
                    })}
                </div>
            ))}
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                {scene.links.map((link, index) => {
                    const [x1, x2] = [PAIR.width, lefts[1]];
                    const [y1, y2] = [middle(0, link.from), middle(1, link.to)];
                    return (
                        <path
                            className="link"
                            key={index}
                            d={`M${x1},${y1}C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`}
                            style={{ opacity: shown(index) }}
                        />
                    );
                })}
            </svg>
            <div className="legend" style={{ top: top + Math.max(...heights) + 28 }}>
                {scene.links.map((link, index) => (
                    <div className="tie" key={index} style={rise(time, from(index))}>
                        <span className="badge">{index + 1}</span>
                        {link.label}
                    </div>
                ))}
            </div>
        </div>
    );
}
