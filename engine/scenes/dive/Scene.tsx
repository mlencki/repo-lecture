import { LEFT, panel, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { between, moment, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { ADVANCE, columns } from '../parts/text.ts';
import './dive.css';

// How small the caller becomes, and where the code that was opened then stands beside it.
const SMALL = 0.46;
const INSIDE = ROOM.width - WIDTH.withPath;

export function Scene({ scene, segment, before, film, time }: SceneProps<'dive'>) {
    const { into, call, at } = scene;
    const same = sameBut(scene, before?.scene, 'at');
    const begins = at === undefined ? moment(segment, 0.3) : segment.start;
    // 1 is before the call and 2 inside it, where a scene without a place ends.
    const stood = same ? (same.at ?? 2) : (at ?? 1);
    const [from, to] = [stood - 1, (at ?? 2) - 1];
    const deep = between(from, to, since(time, begins, 1));
    const [outer, inner] = [film.code[scene.file].lines, film.code[into.file].lines];
    const { rowTop, row, size: letters } = panel(scene.lines, outer, WIDTH.withPath);
    // Where the call stands in the panel: the check holds that it is there.
    const texts = outer.map((line) => line.map(({ text }) => text).join(''));
    const line = Math.max(
        scene.lines[0],
        texts.findIndex((text, index) => index + 1 >= scene.lines[0] && text.includes(call)) + 1,
    );
    const each = letters * ADVANCE;
    const box = {
        left: LEFT + columns(texts[line - 1].slice(0, Math.max(0, texts[line - 1].indexOf(call)))) * each,
        top: rowTop(line) + 2,
        width: columns(call) * each,
        height: row - 4,
    };
    const scale = between(1, SMALL, deep);
    const left = between((ROOM.width - WIDTH.withPath) / 2, 0, deep);
    const [middle, right] = [ROOM.height / 2, left + (box.left + box.width) * scale];
    const [top, bottom] = [box.top, box.top + box.height].map((y) => middle + (y - middle) * scale);
    const opened = panel(into.lines, inner, WIDTH.withPath);
    const x = between(left + box.left * scale, INSIDE, deep);
    const y = between(top, 0, deep);
    const size = between(0.05, 1, deep);
    return (
        <div className="dive">
            <div
                className="caller"
                style={{
                    width: WIDTH.withPath,
                    transform: `translateX(${left}px) scale(${scale})`,
                    opacity: 1 - 0.25 * deep,
                }}
            >
                <CodeBlock excerpt={scene} move={1} lines={outer} width={WIDTH.withPath} />
                <div className="call" style={box} />
            </div>
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true" style={{ opacity: deep }}>
                <path
                    d={`M${right} ${top}L${x} ${y + opened.top * size}V${y + (opened.top + opened.height) * size}L${right} ${bottom}Z`}
                />
            </svg>
            <div
                className="inside"
                style={{
                    width: WIDTH.withPath,
                    transform: `translate(${x}px, ${y}px) scale(${size})`,
                    opacity: Math.min(1, 3 * deep),
                }}
            >
                <CodeBlock excerpt={into} move={1} lines={inner} width={WIDTH.withPath} />
            </div>
        </div>
    );
}
