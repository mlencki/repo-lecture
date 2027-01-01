import { HEAD, heightOf, lengthOf, rowFor, sizeFor, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { FileBar, Row } from '../parts/CodeBlock.tsx';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { depthOf } from './schema.ts';
import '../parts/code.css';
import { type Sizes, variablesOf } from '../parts/sizes.ts';
import { heightOfText } from '../parts/text.ts';
import './blocks.css';

const STEP = 26;
const SIZES = { label: { size: 26, line: 32, weight: 600 }, note: { size: 24, line: 30 } } satisfies Sizes;
const [BESIDE, APART] = [70, 12];

export function Scene({ scene, segment, before, film, time }: SceneProps<'blocks'>) {
    const { file, blocks } = scene;
    const [first, last] = scene.lines;
    const lines = film.code[file].lines.slice(first - 1, last);
    const size = sizeFor(Math.max(0, ...lines.map(lengthOf)), WIDTH.withPath, lines.length);
    const row = rowFor(size);
    const height = heightOf(lines.length, size);
    const top = (ROOM.height - height) / 2;
    const { drawn } = pointing({ scene, segment, before, time }, blocks.length);
    const middle = ([from, to]: [number, number]) => top + HEAD + ((from + to + 1) / 2 - first) * row;
    // Each label stands beside the middle of its block, lower when the one above it is in the way, and all of them in the room.
    const order = blocks
        .map((_, index) => index)
        .sort((a, b) => middle(blocks[a].lines) - middle(blocks[b].lines) || depthOf(blocks, a) - depthOf(blocks, b));
    const room = ROOM.width - WIDTH.withPath - BESIDE;
    const high =
        APART +
        Math.max(
            ...blocks.map(
                ({ label, note }) => heightOfText(label, room, SIZES.label) + heightOfText(note, room, SIZES.note),
            ),
        );
    const places: number[] = [];
    let under = 0;
    for (const [rank, index] of order.entries()) {
        const most = ROOM.height - (order.length - rank) * high;
        places[index] = Math.min(most, Math.max(under, middle(blocks[index].lines) - high / 2));
        under = places[index] + high;
    }
    return (
        <div className="blocks" style={variablesOf(SIZES)}>
            <div className="code" style={{ width: WIDTH.withPath, height, top }}>
                <FileBar file={file} width={WIDTH.withPath} />
                {blocks.map(({ lines: [from, to] }, index) => {
                    const pointed = drawn(index);
                    const depth = depthOf(blocks, index);
                    return (
                        <div
                            className="around"
                            key={`${from}-${to}`}
                            style={{
                                top: HEAD + (from - first) * row + depth * 2,
                                height: (to - from + 1) * row - depth * 4,
                                left: 92 + depth * 8,
                                right: 14 + depth * 14,
                                opacity: emphasis(pointed),
                            }}
                        />
                    );
                })}
                {lines.map((tokens, index) => {
                    const line = first + index;
                    return <Row key={line} line={line} tokens={tokens} top={index * row} size={size} />;
                })}
            </div>
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                {blocks.map(({ lines }, index) => {
                    const x = WIDTH.withPath - 14 - depthOf(blocks, index) * 14;
                    const [from, to] = [middle(lines), places[index] + high / 2];
                    return (
                        <path
                            key={`${lines[0]}-${lines[1]}`}
                            className="tie"
                            style={{ opacity: emphasis(drawn(index)) }}
                            d={`M${x} ${from}C${WIDTH.withPath + STEP} ${from} ${WIDTH.withPath + STEP} ${to} ${WIDTH.withPath + 56} ${to}`}
                        />
                    );
                })}
            </svg>
            {blocks.map(({ lines, label, note }, index) => {
                const pointed = drawn(index);
                return (
                    <div
                        className="label-of"
                        key={`${lines[0]}-${lines[1]}`}
                        data-lit={pointed.lit}
                        style={{
                            left: WIDTH.withPath + BESIDE,
                            top: places[index],
                            height: high,
                            transform: pointed.come.transform,
                            opacity: emphasis(pointed),
                        }}
                    >
                        <b>{label}</b>
                        {note && <span>{note}</span>}
                    </div>
                );
            })}
        </div>
    );
}
