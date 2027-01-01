import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, rise } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { heightOfText, widest, widthOf } from '../parts/text.ts';
import type { SceneOf } from '../schemas.ts';
import './summary.css';

const SIZES = {
    heading: { size: 24, line: 30, weight: 600 },
    point: { size: 34, line: 44, weight: 500 },
    file: { size: 24, line: 30, mono: true },
    sides: 40,
} satisfies Sizes;
const NUMBER = 46;
const FILE = { round: 52, row: 66 };

function rowsOfFiles(files: string[], room: number): number {
    let [rows, left] = [1, room];
    for (const file of files) {
        const width = widthOf(file, SIZES.file) + FILE.round;
        if (width > left) [rows, left] = [rows + 1, room];
        left -= width;
    }
    return rows;
}

function heightIn({ points, files }: SceneOf<'summary'>, width: number): number {
    const room = width - 2 * SIZES.sides;
    if (widest(files, SIZES.file) + FILE.round > room) return Infinity;
    const said = points.reduce((sum, point) => sum + heightOfText(point, room - NUMBER, SIZES.point) + 16, 64);
    return said + (files.length ? 44 + rowsOfFiles(files, room) * FILE.row : 0);
}

export function Scene({ scene, segment, time }: SceneProps<'summary'>) {
    const each = 1 / (scene.points.length + 1);
    const room = roomFor(SIZES, (width) => heightIn(scene, width));
    return (
        <Enlarged room={room} className="summary">
            <div className="heading">To keep</div>
            <ol>
                {scene.points.map((point, index) => (
                    <li key={index} style={rise(time, moment(segment, index * each))}>
                        <span className="count">{index + 1}</span>
                        {point}
                    </li>
                ))}
            </ol>
            <div className="files" style={rise(time, moment(segment, scene.points.length * each))}>
                {scene.files.map((file, index) => (
                    <span key={index}>{file}</span>
                ))}
            </div>
        </Enlarged>
    );
}
