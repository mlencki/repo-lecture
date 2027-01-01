import { useMemo } from 'react';
import type { SceneProps } from '../index.ts';
import { HEAD, LIST, MAP, mapOf, reachOf } from '../parts/filemap.ts';
import { PathHead } from '../parts/PathHead.tsx';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { usesKey } from './schema.ts';
import './uses.css';

const ROW = 118;

function counted(lines: number[], sets: number[]): string {
    if (!lines.length) return 'nowhere';
    const set = lines.filter((line) => sets.includes(line)).length;
    if (!sets.length) return `${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`;
    return [set && `${set} set`, lines.length - set && `${lines.length - set} read`].filter(Boolean).join(' · ');
}

export function Scene({ scene, segment, before, film, time }: SceneProps<'uses'>) {
    const { file, name, sets, parts } = scene;
    const { drawn } = pointing({ scene, segment, before, time }, parts.length);
    const shape = film.shapes?.[file];
    const found = film.uses?.[usesKey(scene)] ?? [];
    const { pitch, top: mapTop, strokes, bandOf } = useMemo(() => mapOf(shape ?? []), [shape]);
    const listTop = HEAD + (ROOM.height - HEAD - parts.length * ROW) / 2;
    return (
        <div className="uses">
            <PathHead path={file} remark={`${name}: ${counted(found, sets)}`} />
            <svg width={LIST} height={ROOM.height} aria-hidden="true">
                <rect
                    className="ground"
                    x={0.5}
                    y={mapTop - 8}
                    width={MAP}
                    height={pitch * (shape?.length ?? 0) + 16}
                    rx={10}
                />
                {parts.map((part, index) => {
                    const entry = { top: listTop + index * ROW + 10, bottom: listTop + (index + 1) * ROW - 10 };
                    return (
                        <path
                            key={part.from}
                            className="reach"
                            style={{ opacity: emphasis(drawn(index)) }}
                            d={reachOf(bandOf([part.from, part.to]), entry)}
                        />
                    );
                })}
                <path
                    className="strokes"
                    d={strokes}
                    style={{ strokeWidth: Math.max(0.7, Math.min(8, pitch * 0.5)) }}
                />
                {found.map((line) => (
                    <rect
                        key={line}
                        className="use"
                        data-sets={sets.includes(line)}
                        x={8}
                        y={mapTop + (line - 0.5) * pitch - Math.max(3, pitch / 2)}
                        width={MAP - 16}
                        height={Math.max(6, pitch)}
                        rx={3}
                    />
                ))}
            </svg>
            {parts.map((part, index) => {
                const pointed = drawn(index);
                const here = found.filter((line) => line >= part.from && line <= part.to);
                return (
                    <div
                        className="stretch"
                        key={part.from}
                        data-lit={pointed.lit}
                        style={{
                            left: LIST,
                            top: listTop + index * ROW,
                            height: ROW,
                            transform: pointed.come.transform,
                            opacity: emphasis(pointed),
                        }}
                    >
                        <b>{part.name}</b>
                        <code>
                            {part.from}-{part.to}
                        </code>
                        <span className="count" data-none={here.length === 0}>
                            {counted(here, sets)}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
