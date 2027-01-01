// Where the shapes of a drawing and their labels lie on its sheet.
import { widthOf } from '../parts/text.ts';

export const SHEET = { width: 160, height: 60, unit: 11 };
const LINE = 3.2;

export type Spot = readonly [number, number];
/** The most points of one shape: enough for the outline of a stroke of a pen. */
export const MOST = 40;
/** What a shape is made of, and how many points say where it is. */
export const POINTS = {
    dot: [1, 1],
    text: [1, 1],
    box: [2, 2],
    circle: [2, 2],
    arc: [3, 3],
    line: [2, MOST],
    arrow: [2, MOST],
    curve: [3, MOST],
    polygon: [3, MOST],
} as const;
export type Kind = keyof typeof POINTS;
export type Shape = { kind: Kind; points: Spot[]; label?: string; lit?: boolean };

export const middle = (points: Spot[]): Spot => [
    points.reduce((all, [x]) => all + x, 0) / points.length,
    points.reduce((all, [, y]) => all + y, 0) / points.length,
];
const far = ([ax, ay]: Spot, [bx, by]: Spot) => Math.hypot(bx - ax, by - ay);

/** An arc about its first point, from the second, clockwise to where the third lies: its radius and its two angles. */
export function turn([about, start, end]: Spot[]) {
    const angle = ([x, y]: Spot) => Math.atan2(y - about[1], x - about[0]);
    const from = angle(start);
    const to = angle(end);
    return { radius: far(about, start), from, to: to > from ? to : to + 2 * Math.PI };
}

export const closed = ({ kind, points }: Shape) => kind === 'curve' && far(points[0], points[points.length - 1]) < 0.01;

/** Each point goes straight, or round `about` the shorter way; the ends of an arc go round its middle by themselves. */
export function onTheWay({ kind, points, about }: Shape & { about?: Spot }, old: Spot[], move: number): Spot[] {
    const straight = (from: number, to: number) => from + (to - from) * move;
    return points.map((point, index) => {
        const before = old[index];
        const own: Spot = [straight(old[0][0], points[0][0]), straight(old[0][1], points[0][1])];
        const round = about ?? (kind === 'arc' && index ? own : undefined);
        if (!round) return [straight(before[0], point[0]), straight(before[1], point[1])];
        // An arc that moves as a whole turns about its middle wherever that is; its old end is seen from its old middle.
        const [was, now] = about ? [about, about] : [old[0], points[0]];
        const from = Math.atan2(before[1] - was[1], before[0] - was[0]);
        const by = Math.atan2(point[1] - now[1], point[0] - now[0]) - from;
        const angle = from + Math.atan2(Math.sin(by), Math.cos(by)) * move;
        const radius = straight(far(was, before), far(now, point));
        return [round[0] + radius * Math.cos(angle), round[1] + radius * Math.sin(angle)];
    });
}

type Label = { x: number; y: number; w: number; h: number };

const widthOfLabel = ({ label = '', lit }: Shape): number =>
    widthOf(label, { size: 25, weight: lit ? 600 : 400 }) / SHEET.unit;

/** In the middle of what has an inside, beside a line, outside an arc, over a dot. */
export function labelOf(shape: Shape, wide = widthOfLabel(shape)): Label {
    const { kind, points } = shape;
    const size = { w: wide, h: LINE };
    /** How far its middle must go in a direction for all of it to be clear of a line. */
    const clear = (x: number, y: number) => (Math.abs(x) * size.w + Math.abs(y) * size.h) / 2 + 0.7;
    if (kind === 'dot') return { x: points[0][0], y: points[0][1] - 3.4, ...size };
    if (kind === 'arc') {
        const { radius, from, to } = turn(points);
        const along = (from + to) / 2;
        const [cos, sin] = [Math.cos(along), Math.sin(along)];
        const out = radius + clear(cos, sin);
        return { x: points[0][0] + cos * out, y: points[0][1] + sin * out, ...size };
    }
    if (kind === 'line' || kind === 'arrow' || kind === 'curve') {
        const at = Math.floor((points.length - 1) / 2);
        const [[ax, ay], [bx, by]] = [points[at], points[at + 1]];
        const long = far([ax, ay], [bx, by]) || 1;
        // The side that looks up, or right of a line that goes straight up.
        const side = bx - ax < 0 || (bx === ax && by < ay) ? -1 : 1;
        const [nx, ny] = [((by - ay) / long) * side, (-(bx - ax) / long) * side];
        return { x: (ax + bx) / 2 + nx * clear(nx, ny), y: (ay + by) / 2 + ny * clear(nx, ny), ...size };
    }
    const [x, y] = kind === 'circle' ? points[0] : middle(points);
    return { x, y, ...size };
}

export function inside({ kind, points }: Shape): number {
    if (kind === 'box') return Math.abs(points[1][0] - points[0][0]) - 1;
    return kind === 'circle' ? far(points[0], points[1]) * 1.9 : SHEET.width;
}

export function reach({ kind, points }: Shape): Spot[] {
    if (kind !== 'circle' && kind !== 'arc') return points;
    const [[x, y], edge] = points;
    const radius = far([x, y], edge);
    if (kind === 'circle')
        return [
            [x - radius, y - radius],
            [x + radius, y + radius],
        ];
    const { from, to } = turn(points);
    return Array.from({ length: 25 }, (_, step) => {
        const angle = from + ((to - from) * step) / 24;
        return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)] as const;
    });
}
