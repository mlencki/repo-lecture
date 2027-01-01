import { panel, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { continued } from '../parts/continued.ts';
import { arrive, moment, rise, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { rowsOf } from '../parts/text.ts';
import './annotate.css';

const WIDTH_OF_NOTE = 522;
const GAP = 12;
/** The sizes of a note, with the height of a line of it: the largest in which all of them have place. */
const SIZES = [
    { size: 34, line: 46 },
    { size: 31, line: 42 },
    { size: 28, line: 39 },
    { size: 25, line: 36 },
];

function noteStyle(texts: string[]) {
    const styles = SIZES.map(({ size, line }) => {
        const heights = texts.map((text) => rowsOf(text, WIDTH_OF_NOTE, { size }) * line + 16);
        return { font: { fontSize: size, lineHeight: `${line}px` }, heights };
    });
    const fits = ({ heights }: (typeof styles)[number]) =>
        heights.reduce((sum, height) => sum + height + GAP, -GAP) <= ROOM.height;
    return styles.find(fits) ?? styles[styles.length - 1];
}

/** Where each note goes: level with its line, moved down past the note above and up off the bottom of the room. */
function places(wanted: number[], heights: number[]): number[] {
    const tops: number[] = [];
    let under = 0;
    for (const [index, top] of wanted.entries()) {
        tops[index] = Math.max(top, under);
        under = tops[index] + heights[index] + GAP;
    }
    for (let index = tops.length - 1, floor = ROOM.height; index >= 0; index--) {
        tops[index] = Math.min(tops[index], floor - heights[index]);
        floor = tops[index] - GAP;
    }
    return tops;
}

export function Scene({ scene, segment, before, film, time }: SceneProps<'annotate'>) {
    const { lines } = film.code[scene.file];
    const was = continued(scene, before?.scene);
    const { rowTop } = panel(scene.lines, lines, WIDTH.withPath);
    const from = (index: number) => moment(segment, index / scene.notes.length);
    const { font, heights } = noteStyle(scene.notes.map(({ text }) => text));
    const tops = places(
        scene.notes.map((note) => rowTop(note.line)),
        heights,
    );
    return (
        <div className="annotate">
            <CodeBlock
                excerpt={scene}
                was={was}
                move={arrive(segment, time)}
                lines={lines}
                width={WIDTH.withPath}
                badges={scene.notes.map((note, index) => ({
                    line: note.line,
                    label: String(index + 1),
                    shown: since(time, from(index)),
                }))}
            />
            {scene.notes.map((note, index) => (
                <div
                    className="note"
                    key={index}
                    style={{ top: tops[index], height: heights[index], ...font, ...rise(time, from(index)) }}
                >
                    <span className="badge">{index + 1}</span>
                    <p>{note.text}</p>
                </div>
            ))}
        </div>
    );
}
