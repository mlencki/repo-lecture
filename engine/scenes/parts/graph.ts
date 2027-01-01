// dagre does the arithmetic; this gives it our boxes and brings its answer into the room of a scene.
import dagre from '@dagrejs/dagre';
import { LARGEST, ROOM } from './room.ts';
import { type Placed, widthOf } from './text.ts';

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
type Box = Size & { id: string };
type Link = { from: string; to: string; label?: Size };
export type Frame = { name: string; nodes: string[] };
type Layout = Size & {
    /** The graph is drawn at this scale, with its corner here, so that it lies inside the room. */
    scale: number;
    left: number;
    top: number;
    nodes: Record<string, Point & Size>;
    /** For each arrow, in the order given: the points it goes through, and the middle of its name. */
    links: { points: Point[]; label?: Point }[];
    frames: (Point & Size)[];
};

// How far an arrow from a box to itself rises above it, and the room it needs there with its name.
const LOOP = 56;
const OVER = LOOP + 34;
const [SIDE, NAME] = [20, 46];

function edgeOf({ x, y, width, height }: Point & Size, from: Point): Point {
    const [across, down] = [from.x - (x + width / 2), from.y - (y + height / 2)];
    const share = Math.min(1, 1 / Math.max(Math.abs(across) / (width / 2), Math.abs(down) / (height / 2), 1e-9));
    return { x: x + width / 2 + across * share, y: y + height / 2 + down * share };
}

/** What dagre is asked: it lays out the boxes, and every arrow but one from a box to itself. */
function laidOut(boxes: Box[], links: Link[], direction: 'right' | 'down', frames: Frame[]) {
    const looped = loopedOf(links);
    const graph = new dagre.graphlib.Graph({ multigraph: true, compound: frames.length > 0 });
    graph.setGraph({ rankdir: direction === 'right' ? 'LR' : 'TB', nodesep: 40, ranksep: 28, marginx: 0, marginy: 0 });
    // Frames need room between the boxes for their edges and their names, and round the whole.
    if (frames.length) Object.assign(graph.graph(), { nodesep: 84, ranksep: 76, marginx: SIDE + 2, marginy: NAME + 2 });
    // A box takes the room of an arrow to itself too, above it and as much below, so that its middle stays its
    // middle.
    for (const { id, width, height } of boxes)
        graph.setNode(id, { width, height: height + (looped.has(id) ? 2 * OVER : 0) });
    for (const [index, { nodes }] of frames.entries()) {
        graph.setNode(`frame ${index}`, {});
        for (const id of nodes) graph.setParent(id, `frame ${index}`);
    }
    for (const [index, { from, to, label = { width: 0, height: 0 } }] of links.entries())
        if (from !== to) graph.setEdge(from, to, { ...label, labelpos: 'c' }, String(index));
    dagre.layout(graph);
    return graph;
}

const loopedOf = (links: Link[]) => new Set(links.filter(({ from, to }) => from === to).map(({ from }) => from));

function frameOf(own: (Point & Size)[]): Point & Size {
    const [x, y] = [Math.min(...own.map((box) => box.x)) - SIDE, Math.min(...own.map((box) => box.y)) - NAME];
    return {
        x,
        y,
        width: Math.max(...own.map((box) => box.x + box.width)) + SIDE - x,
        height: Math.max(...own.map((box) => box.y + box.height)) + SIDE - y,
    };
}

function loopOver({ x, y, width }: Point & Size, label?: Size): Layout['links'][number] {
    const middle = x + width / 2;
    return {
        points: [
            { x: middle - 40, y },
            { x: middle - 40, y: y - LOOP },
            { x: middle + 40, y: y - LOOP },
            { x: middle + 40, y },
        ],
        label: label && { x: middle, y: y - LOOP - 10 },
    };
}

function layout(boxes: Box[], links: Link[], direction: 'right' | 'down', { room = ROOM, frames = [] }: Graph): Layout {
    const graph = laidOut(boxes, links, direction, frames);
    const looped = loopedOf(links);
    const nodes: Layout['nodes'] = {};
    for (const { id, width, height } of boxes) {
        const { x, y } = graph.node(id);
        nodes[id] = { x: x - width / 2, y: y - height / 2, width, height };
    }
    const drawn = links.map(({ from, to, label }, index) => {
        if (from === to) return loopOver(nodes[from], label);
        const edge = graph.edge({ v: from, w: to, name: String(index) });
        const points: Point[] = [...edge.points];
        // Its ends lie on the room of the box: they are brought to the box itself.
        if (looped.has(from)) points[0] = edgeOf(nodes[from], points[1]);
        if (looped.has(to)) points[points.length - 1] = edgeOf(nodes[to], points[points.length - 2]);
        return { points, label: label && { x: edge.x as number, y: edge.y as number } };
    });
    const { width = 0, height = 0 } = graph.graph();
    const scale = Math.min(LARGEST, room.width / width, room.height / height);
    return {
        width,
        height,
        scale,
        left: (room.width - width * scale) / 2,
        top: (room.height - height * scale) / 2,
        nodes,
        links: drawn,
        frames: frames.map((frame) => frameOf(frame.nodes.map((id) => nodes[id]))),
    };
}

export const SHAPES = {
    box: { width: 280, height: 88 },
    pill: { width: 264, height: 68 },
    valued: { width: 280, height: 128 },
};
const BORDER = 1;
/** Below this scale the names in a graph are too small to read from a seat. */
export const SMALLEST = 0.7;

/** A graph as a scene gives it. `room` is a smaller room than that of the whole scene. */
export type Graph = {
    ids: string[];
    links: { from: string; to: string; label?: string }[];
    shape: keyof typeof SHAPES;
    room?: Size;
    frames?: Frame[];
};

/** Room for a number: a scene that goes on may bring one to an arrow that had none. */
const LEAST_TAG = 84;
const tag = (label: string) => ({ width: Math.max(LEAST_TAG, widthOf(label, { size: 20 })) + 24, height: 30 });

/** A graph laid out in the room of a scene, running right or down, whichever lets it be drawn larger. */
export function arrange(graph: Graph): Layout {
    const { ids, links, shape } = graph;
    const boxes = ids.map((id) => ({ id, ...SHAPES[shape] }));
    const valued = shape === 'valued';
    const sized = links.map(({ from, to, label = '' }) => ({
        from,
        to,
        label: label || valued ? tag(label) : undefined,
    }));
    const [right, down] = (['right', 'down'] as const).map((direction) => layout(boxes, sized, direction, graph));
    return down.scale > right.scale ? down : right;
}

/** The words in the boxes of a graph; `list` is the field of the scene that holds the boxes. */
export const NOTE = { size: 22 };
export const boxTexts = (
    nodes: { label: string; note?: string }[],
    shape: keyof typeof SHAPES,
    list = 'nodes',
): Placed[] =>
    nodes.flatMap(({ label, note = '' }, index) => {
        const room = SHAPES[shape].width - 2 * BORDER;
        return [
            { text: label, font: { size: 24, weight: 500 }, room, path: [list, index, 'label'] },
            { text: note, font: { size: 18 }, room, path: [list, index, 'note'] },
        ];
    });

/** What to tell the author of a graph that cannot be drawn large enough to read; nothing when it can. */
export function tooLarge(drawn: Layout): string | undefined {
    if (drawn.scale >= SMALLEST) return undefined;
    return `too large to read on the stage (it would be drawn at ${Math.round(drawn.scale * 100)}% of its size): fewer boxes, shorter names, or two scenes`;
}
