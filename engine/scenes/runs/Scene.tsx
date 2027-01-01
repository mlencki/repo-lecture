import { easeLinear } from 'd3-ease';
import { FOOT, HEAD, heightOf, lengthOf, rowFor, sizeFor, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { FileBar, Row } from '../parts/CodeBlock.tsx';
import { moment, progress, rise, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { partingOf, partingShare } from './schema.ts';
import '../parts/code.css';
import { type Sizes, variablesOf } from '../parts/sizes.ts';
import { heightOfText } from '../parts/text.ts';
import './runs.css';

const SIZES = {
    name: { size: 25, line: 40, weight: 600 },
    end: { size: 24, line: 30 },
    width: 232,
    sides: 10,
    ends: 6,
} satisfies Sizes;
const WAY = 285;
const LEFT = WIDTH.withPath + 40;
const NAME = 60;
const END = 150;
/** The share of the voice between the beginnings of the two runs, and the one each takes for its way. */
const [APART, LONG] = [0.5, 0.42];

export function Scene({ scene, segment, film, time }: SceneProps<'runs'>) {
    const { file, runs } = scene;
    const [first, last] = scene.lines;
    const lines = film.code[file].lines.slice(first - 1, last);
    const size = sizeFor(
        Math.max(0, ...lines.map(lengthOf)),
        WIDTH.withPath,
        lines.length,
        ROOM.height - HEAD - FOOT - END + 60,
    );
    const row = rowFor(size);
    const height = heightOf(lines.length, size);
    // How each run ends stands under the lines, and beside a long excerpt over its foot.
    const top = Math.max(0, Math.min((ROOM.height - height) / 2, ROOM.height - height - END + 60));
    const y = (line: number) => top + HEAD + (line - first + 0.5) * row;
    const parting = partingOf(runs) as number;
    const parted = since(time, moment(segment, APART + LONG * partingShare(runs)));
    return (
        <div className="runs" style={variablesOf(SIZES)}>
            <div className="code" style={{ width: WIDTH.withPath, height, top }}>
                <FileBar file={file} width={WIDTH.withPath} />
                <div className="light" style={{ top: HEAD + (parting - first) * row, height: row, opacity: parted }} />
                {lines.map((tokens, index) => {
                    const line = first + index;
                    return <Row key={line} line={line} tokens={tokens} top={index * row} size={size} />;
                })}
            </div>
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                <path
                    className="parting"
                    style={{ opacity: parted }}
                    d={`M${WIDTH.withPath} ${y(parting)}H${ROOM.width}`}
                />
                {runs.map(({ name, through }, index) => {
                    const x = LEFT + index * WAY + 24;
                    const come = progress(
                        time,
                        moment(segment, index * APART),
                        moment(segment, index * APART + LONG),
                        easeLinear,
                    );
                    const [from, to] = [y(through[0]), y(through[through.length - 1])];
                    const reached = from + (to - from) * come;
                    return (
                        <g key={name} data-run={index}>
                            <path
                                className="way"
                                d={`M${x} ${from}V${reached}`}
                                style={{ opacity: come > 0 ? 1 : 0 }}
                            />
                            {lines.map((_, index) => {
                                const line = first + index;
                                const runs = through.includes(line) && y(line) <= reached + 0.5 && come > 0;
                                return (
                                    <circle
                                        key={line}
                                        cx={x}
                                        cy={y(line)}
                                        r={runs ? 11 : 4}
                                        className={runs ? 'ran' : 'idle'}
                                    />
                                );
                            })}
                        </g>
                    );
                })}
            </svg>
            {runs.map(({ name, through, end }, index) => {
                const from = moment(segment, index * APART);
                const high = 2 * SIZES.ends + heightOfText(end, SIZES.width - 2 * SIZES.sides, SIZES.end);
                const under = y(through[through.length - 1]) + 22;
                return (
                    <div key={name} data-run={index}>
                        <b
                            style={{
                                left: LEFT + index * WAY,
                                top: Math.max(0, top + HEAD - NAME),
                                ...rise(time, from),
                            }}
                        >
                            {name}
                        </b>
                        <p
                            style={{
                                left: LEFT + index * WAY + 44,
                                top: Math.min(under - 40, ROOM.height - high),
                                ...rise(time, from + segment.spoken * LONG),
                            }}
                        >
                            {end}
                        </p>
                    </div>
                );
            })}
        </div>
    );
}
