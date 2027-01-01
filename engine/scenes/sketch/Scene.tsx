import { curveCatmullRom, curveCatmullRomClosed, line } from 'd3-shape';
import type { SceneProps } from '../index.ts';
import { useArrowHead } from '../parts/Arrow.tsx';
import { continued } from '../parts/continued.ts';
import { arrive, between, moment, progress, since } from '../parts/motion.ts';
import type { SceneOf } from '../schemas.ts';
import { closed, type Kind, labelOf, onTheWay, SHEET, type Spot, turn } from './drawing.ts';
import './sketch.css';

const FAINT = 0.3;

type Shape = SceneOf<'sketch'>['shapes'][number];
const strengthOf = ({ look }: Shape) => (look === 'faint' ? FAINT : 1);
const U = SHEET.unit;
const at = ([x, y]: Spot) => `${x * U} ${y * U}`;

const smooth = line<Spot>(
    ([x]) => x * U,
    ([, y]) => y * U,
);

function outline(kind: Kind, points: Spot[]): string {
    const [[x, y], next] = points;
    if (kind === 'text') return '';
    if (kind === 'box') return `M${at([x, y])}H${next[0] * U}V${next[1] * U}H${x * U}Z`;
    if (kind === 'dot' || kind === 'circle') {
        const radius = kind === 'dot' ? 8 : Math.hypot(next[0] - x, next[1] - y) * U;
        return `M${x * U - radius} ${y * U}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`;
    }
    if (kind === 'arc') {
        const { radius, from, to } = turn(points);
        const end = (angle: number) => at([x + radius * Math.cos(angle), y + radius * Math.sin(angle)]);
        return `M${end(from)}A${radius * U} ${radius * U} 0 ${Number(to - from > Math.PI)} 1 ${end(to)}`;
    }
    if (kind === 'curve')
        return (
            (closed({ kind, points })
                ? smooth.curve(curveCatmullRomClosed)(points.slice(0, -1))
                : smooth.curve(curveCatmullRom)(points)) ?? ''
        );
    return `M${points.map(at).join('L')}${kind === 'polygon' ? 'Z' : ''}`;
}

/** The kinds that are drawn as a pen draws them, from their start to their end, when they come. */
const PENNED: Kind[] = ['line', 'arrow', 'arc', 'curve', 'polygon'];

export function Scene({ scene, segment, before, time }: SceneProps<'sketch'>) {
    const arrow = useArrowHead();
    const litArrow = useArrowHead('lit');
    const { title, shapes } = scene;
    const was = continued(scene, before?.scene);
    const move = progress(time, segment.voice, moment(segment, 0.4));
    const old = (shape: Shape) =>
        was?.shapes.find(
            ({ id, kind, points }) => id === shape.id && kind === shape.kind && points.length === shape.points.length,
        );
    const fresh = shapes.filter((shape) => !old(shape));
    /** When a new shape comes: at its words or with the shape before it that has some; without any words, one after another. */
    const comes = (index: number) => {
        if (!segment.cues)
            return moment(segment, (was ? 0.35 : 0) + (0.55 * fresh.indexOf(shapes[index])) / fresh.length);
        const cue = shapes.slice(0, index + 1).filter((shape) => shape.said).length - 1;
        return cue < 0 ? segment.start : moment(segment, segment.cues[cue]);
    };
    const drawn = shapes.map((shape, index) => {
        const from = old(shape);
        const points = from ? onTheWay(shape, from.points, move) : shape.points;
        const come = comes(index);
        const penned = PENNED.includes(shape.kind) && !['dashed', 'filled', 'solid'].includes(shape.look ?? '');
        // A shape that was there is lit at its words, or else when everything has come to its new place.
        const lighting = shape.said ? since(time, come) : move;
        const now = { ...shape, points, penned };
        if (!from)
            return {
                ...now,
                light: Number(shape.lit ?? false),
                shown: since(time, come, penned ? 1 : 0.5),
                strength: strengthOf(shape),
                named: undefined,
                renamed: false,
            };
        return {
            ...now,
            light: between(Number(from.lit ?? false), Number(shape.lit ?? false), lighting),
            shown: 1,
            // One that steps back does so while the others move.
            strength: between(strengthOf(from), strengthOf(shape), move),
            named: from.label,
            renamed: from.label !== shape.label,
        };
    });
    const gone =
        was?.shapes.filter((shape) => !shapes.some((each) => each.id === shape.id && old(each) === shape)) ?? [];
    const leaving = 1 - arrive(segment, time);
    return (
        <div className="sketch-of">
            <div className="eyebrow">
                {title}
                <em>a free drawing, not checked against the code</em>
            </div>
            <div className="sheet" style={{ width: SHEET.width * U, height: SHEET.height * U }}>
                <svg width={SHEET.width * U} height={SHEET.height * U} aria-hidden="true">
                    {arrow.head}
                    {litArrow.head}
                    {gone.map(({ id, kind, points, look }) => (
                        <path
                            key={`gone ${id}`}
                            data-kind={kind}
                            data-look={look}
                            d={outline(kind, points)}
                            style={{ opacity: leaving }}
                        />
                    ))}
                    {drawn.map(({ id, kind, points, look, light, shown, penned, strength }) => {
                        const d = outline(kind, points);
                        const pen = penned && shown < 1 ? { pathLength: 1, strokeDasharray: `${shown} 2` } : {};
                        // An arrow has its head when the pen has come to its end.
                        const head = kind === 'arrow' && (!penned || shown > 0.97);
                        return (
                            <g
                                key={id}
                                data-kind={kind}
                                data-look={look}
                                style={{ opacity: strength * (penned ? Math.min(1, shown * 8) : shown) }}
                            >
                                <path
                                    d={d}
                                    {...pen}
                                    markerEnd={head ? arrow.end : undefined}
                                    style={{ opacity: 1 - light }}
                                />
                                <path
                                    className="lit"
                                    d={d}
                                    {...pen}
                                    markerEnd={head ? litArrow.end : undefined}
                                    style={{ opacity: light }}
                                />
                            </g>
                        );
                    })}
                </svg>
                {gone.map((shape) => shape.label && <Label key={`gone ${shape.id}`} shape={shape} opacity={leaving} />)}
                {drawn.map(
                    (shape) =>
                        shape.renamed &&
                        shape.named && (
                            <Label
                                key={`was ${shape.id}`}
                                shape={{ ...shape, label: shape.named }}
                                opacity={Math.max(0, 1 - 2 * move)}
                            />
                        ),
                )}
                {drawn.map(
                    (shape) =>
                        shape.label && (
                            <Label
                                key={shape.id}
                                shape={shape}
                                lit={shape.lit}
                                opacity={shape.strength * (shape.renamed ? Math.max(0, 2 * move - 1) : shape.shown)}
                            />
                        ),
                )}
            </div>
        </div>
    );
}

function Label({
    shape,
    lit,
    opacity,
}: {
    shape: Pick<Shape, 'kind' | 'label' | 'look' | 'lit'> & { points: Spot[] };
    lit?: boolean;
    opacity: number;
}) {
    const { x, y } = labelOf(shape);
    const onInk = shape.look === 'solid' && ['box', 'circle', 'polygon'].includes(shape.kind);
    return (
        <span data-lit={lit} data-on-ink={onInk} style={{ left: x * U, top: y * U, opacity }}>
            {shape.label}
        </span>
    );
}
