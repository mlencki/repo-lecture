import { curveBasis, line } from 'd3-shape';
import { useMemo } from 'react';
import { useArrowHead } from './Arrow.tsx';
import { arrange, type Frame, NOTE, type Point, SHAPES, type Size } from './graph.ts';
import { between, dimmed } from './motion.ts';
import './graph.css';
import { Press } from './Press.tsx';
import { sizeWithin } from './text.ts';

type Node = { id: string; label: string; note?: string; value?: string };
type Link = { from: string; to: string; label?: string };

const through = line<Point>(
    (point) => point.x,
    (point) => point.y,
).curve(curveBasis);

/**
 * Boxes and the arrows between them. The mark goes from `was` to `at`, as far as `move` (0 to 1). Only `shown` boxes
 * are drawn yet, after `wasShown`; the rest keep their room. `press` makes a box a button, `seen` are those opened,
 * and `path` is lit box by box as far as its `shown` (2.5: two and a half) while the others fade.
 */
export function Graph({
    nodes,
    links,
    shape,
    at,
    was,
    shown,
    wasShown,
    move,
    room,
    press,
    seen,
    path,
    back,
    wasNodes,
    frames,
}: {
    nodes: Node[];
    links: Link[];
    shape: keyof typeof SHAPES;
    at?: string;
    was?: string;
    shown?: number;
    wasShown?: number;
    move: number;
    room?: Size;
    press?(id: string): (() => void) | undefined;
    seen?: string[];
    path?: { nodes: string[]; shown: number };
    back?: boolean;
    /** The boxes as they were in the segment before: a value that is another now lights up. */
    wasNodes?: Node[];
    /** Boxes that belong together, each lot in a frame with its name. */
    frames?: Frame[];
}) {
    const arrow = useArrowHead();
    const litArrow = useArrowHead('lit');
    // Where everything goes depends on the graph and not on the time: it is worked out once, not for every frame.
    const drawn = useMemo(
        () => arrange({ ids: nodes.map((node) => node.id), links, shape, room, frames }),
        [nodes, links, shape, room, frames],
    );
    const here = at ? drawn.nodes[at] : undefined;
    // Where the mark comes from: nowhere, when the box before is not one of this graph.
    const from = was ? drawn.nodes[was] : undefined;
    /** How much of a box is there (0 to 1): all of it unless the graph is being built up and its turn has not come. */
    const there = (id: string) => {
        const index = nodes.findIndex((node) => node.id === id);
        return shown === undefined ? 1 : between(Number(index < (wasShown ?? shown)), Number(index < shown), move);
    };
    const thereOf = (link: Link) => Math.min(there(link.from), there(link.to));
    const way = path?.nodes ?? [];
    /** How far the light of the path has come to the box at a place on it (0 to 1). */
    const reached = (place: number) => Math.min(1, Math.max(0, (path?.shown ?? 0) - place));
    /** The same for a box by its id: 0 off the path, and for a box the path comes to twice, the further of the two. */
    const lit = (id: string) => Math.max(0, ...way.map((each, place) => (each === id ? reached(place) : 0)));
    /** An arrow is on the path wherever it joins two boxes that follow one another there; it is lit as its end is. */
    const litLink = ({ from, to }: Link) =>
        Math.max(0, ...way.map((each, place) => (each === from && way[place + 1] === to ? reached(place + 1) : 0)));
    const faded = path ? 1 - 0.55 * Math.min(1, path.shown) : 1;
    const opacityOf = (id: string) => there(id) * (path && !lit(id) ? faded : 1);
    const along = (pick: (rect: Point) => number) => (here ? between(pick(from ?? here), pick(here), move) : 0);
    return (
        <div
            className="graph"
            data-shape={shape}
            style={{
                left: drawn.left,
                top: drawn.top,
                width: drawn.width,
                height: drawn.height,
                transform: `scale(${drawn.scale})`,
            }}
        >
            {frames?.map(({ name, nodes }, index) => {
                const { x: left, y: top, width, height } = drawn.frames[index];
                return (
                    <div
                        className="frame"
                        key={name}
                        style={{ left, top, width, height, opacity: Math.max(...nodes.map(there)) }}
                    >
                        {name}
                    </div>
                );
            })}
            <svg width={drawn.width} height={drawn.height} aria-hidden="true">
                {arrow.head}
                {path && litArrow.head}
                {path &&
                    drawn.links.map((link, index) => (
                        <path
                            className="link lit"
                            key={index}
                            d={through(link.points) ?? ''}
                            markerEnd={litArrow.end}
                            style={{ opacity: litLink(links[index]) }}
                        />
                    ))}
                {drawn.links.map((link, index) => (
                    <path
                        className="link"
                        key={index}
                        d={through(back ? [...link.points].reverse() : link.points) ?? ''}
                        markerEnd={arrow.end}
                        // An arrow of the lit path gives way to its lit copy; the others fade with the boxes off the path.
                        style={{ opacity: thereOf(links[index]) * (path ? (1 - litLink(links[index])) * faded : 1) }}
                    />
                ))}
            </svg>
            {drawn.links.map(
                (link, index) =>
                    link.label &&
                    links[index].label && (
                        <span
                            className="tag"
                            key={index}
                            style={{ left: link.label.x, top: link.label.y, opacity: thereOf(links[index]) }}
                        >
                            {links[index].label}
                        </span>
                    ),
            )}
            {/* The mark goes over the ground of every box and under its words: no box is bare while the mark is on its way. */}
            {nodes.map(({ id }) => {
                const { x: left, y: top, width, height } = drawn.nodes[id];
                return <div className="ground" key={id} style={{ left, top, width, height, opacity: opacityOf(id) }} />;
            })}
            {here && (
                <div
                    className="mark"
                    style={{
                        left: along((rect) => rect.x),
                        top: along((rect) => rect.y),
                        width: here.width,
                        height: here.height,
                        opacity: from ? 1 : move,
                    }}
                />
            )}
            {[...new Set(way)].map((id) => (
                <div
                    className="mark"
                    key={id}
                    style={{ ...drawn.nodes[id], left: drawn.nodes[id].x, top: drawn.nodes[id].y, opacity: lit(id) }}
                />
            ))}
            {nodes.map((node) => {
                const strength =
                    at === undefined
                        ? 1
                        : between(Number(was !== undefined && node.id === was), Number(node.id === at), move);
                const changed =
                    wasNodes !== undefined && wasNodes.find(({ id }) => id === node.id)?.value !== node.value;
                return (
                    <Press
                        press={press?.(node.id)}
                        label={node.label}
                        className="node"
                        key={node.id}
                        data-node={node.id}
                        data-current={node.id === at || lit(node.id) > 0}
                        data-seen={seen?.includes(node.id)}
                        style={{
                            ...drawn.nodes[node.id],
                            left: drawn.nodes[node.id].x,
                            top: drawn.nodes[node.id].y,
                            opacity: opacityOf(node.id),
                        }}
                    >
                        <b style={{ opacity: dimmed(0.65, strength) }}>{node.label}</b>
                        {node.note && (
                            <small style={{ fontSize: sizeWithin(SHAPES[shape].width - 20, node.note, NOTE) }}>
                                {node.note}
                            </small>
                        )}
                        {node.value && (
                            <code data-new={changed} style={{ opacity: changed ? move : 1 }}>
                                {node.value}
                            </code>
                        )}
                    </Press>
                );
            })}
        </div>
    );
}
