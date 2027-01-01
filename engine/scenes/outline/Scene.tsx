import { useMemo } from 'react';
import { firstRows, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { HEAD, LIST, MAP, mapOf, reachOf } from '../parts/filemap.ts';
import { dimmed } from '../parts/motion.ts';
import { PathHead } from '../parts/PathHead.tsx';
import { Press } from '../parts/Press.tsx';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import './outline.css';

const HIGH = ROOM.height - HEAD;
// A part has as much room as there is, between these two heights; its words are larger with it.
const ROW = { least: 80, most: 118 };

/** The lines of a file as strokes, joined to what each part is for. A press on a part shows its first lines. */
export function Scene({ scene, segment, before, film, time, reply, onReply }: SceneProps<'outline'>) {
    const { file, parts } = scene;
    const { drawn } = pointing({ scene, segment, before, time }, parts.length);
    const shape = film.shapes?.[file];
    const lines = shape?.length ?? 0;
    // It does not depend on the time, and a file may be long: it is worked out once, not for every frame.
    const { pitch, top: mapTop, strokes, bandOf } = useMemo(() => mapOf(shape ?? []), [shape]);
    const row = Math.min(ROW.most, HIGH / parts.length);
    const listTop = HEAD + (HIGH - parts.length * row) / 2;
    const opened = parts[reply as number];
    return (
        <div className="outline-of">
            {opened ? (
                <button type="button" className="back" onClick={() => onReply?.(undefined)}>
                    ← All parts
                </button>
            ) : (
                <PathHead path={file} remark={`${lines} lines`} />
            )}
            <svg width={LIST} height={ROOM.height} aria-hidden="true">
                <rect className="ground" x={0.5} y={mapTop - 8} width={MAP} height={pitch * lines + 16} rx={10} />
                {parts.map((part, index) => {
                    const { top, bottom } = bandOf(part.lines);
                    const { come, strength } = drawn(index);
                    const entry = { top: listTop + index * row + 6, bottom: listTop + (index + 1) * row - 6 };
                    // Opened, the part alone is lit, and reaches to the code instead of its name.
                    if (opened)
                        return (
                            part === opened && <path key={top} className="reach" d={`M4 ${top}H${MAP}V${bottom}H4Z`} />
                        );
                    return (
                        <path
                            key={top}
                            className="reach"
                            style={{ opacity: come.opacity * dimmed(0.25, strength) }}
                            d={reachOf({ top, bottom }, entry)}
                        />
                    );
                })}
                <path
                    className="strokes"
                    d={strokes}
                    style={{ strokeWidth: Math.max(0.7, Math.min(8, pitch * 0.5)) }}
                />
            </svg>
            {opened ? (
                <>
                    {parts.map((part, index) => {
                        const { top, bottom } = bandOf(part.lines);
                        const press = () => onReply?.(index);
                        return (
                            <button
                                type="button"
                                className="band"
                                key={top}
                                aria-label={part.name}
                                style={{ top, height: bottom - top, width: MAP }}
                                onClick={press}
                            />
                        );
                    })}
                    <div className="opened">
                        <CodeBlock
                            excerpt={{ file, lines: firstRows(opened.lines) }}
                            move={1}
                            lines={film.code[file].lines}
                            width={WIDTH.withPath}
                        />
                    </div>
                </>
            ) : (
                parts.map((part, index) => {
                    const pointed = drawn(index);
                    return (
                        <Press
                            className="stretch"
                            key={part.lines[0]}
                            press={onReply && (() => onReply(index))}
                            data-lit={pointed.lit}
                            style={{
                                left: LIST,
                                top: listTop + index * row,
                                height: row,
                                fontSize: Math.min(37, 29 * (row / ROW.least)),
                                transform: pointed.come.transform,
                                opacity: emphasis(pointed),
                            }}
                        >
                            <b>{part.name}</b>
                            <code>
                                {part.lines[0]}-{part.lines[1]}
                            </code>
                            {part.note && <span>{part.note}</span>}
                        </Press>
                    );
                })
            )}
        </div>
    );
}
