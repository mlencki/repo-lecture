import type { Size } from './graph.ts';
import { type Sizes, smallestText } from './sizes.ts';

export const STAGE = { width: 1920, height: 1080 };
// The room of a scene on the stage: `.stage .scene` in stage.css has this size, and every scene lays itself out in it.
export const ROOM = { width: 1760, height: 720 };

/** The most a small picture is enlarged: beyond it the text of one scene would shout beside that of the next. */
export const LARGEST = 1.5;
/** Below its own size a picture is drawn only where its words would else be cut. */
const SMALLEST = 0.75;
const STEP = 0.05;
const SCALES = Array.from(
    { length: Math.round((LARGEST - SMALLEST) / STEP) + 1 },
    (_, index) => LARGEST - index * STEP,
);
/** The size of text that is still read when the page is in a window of 1280 by 720: 11 pixels there. */
export const READABLE = 23.5;

/** The room a picture lays itself out in: smaller than the scene's, and drawn enlarged to fill it. */
export type Room = Size & {
    scale: number;
    top: number;
    sizes: Sizes;
};

/** The height a picture needs at a width; infinity where a text of it would be cut. */
export type HeightIn = (width: number) => number;

/** The largest scale at which no text breaks into more lines; a larger one only for text that is else too small to read. */
function scaleOf(sizes: Sizes, heightIn: HeightIn, within: Size): number {
    const fits = SCALES.filter((scale) => heightIn(within.width / scale) <= within.height / scale);
    const unbroken = fits.find((scale) => heightIn(within.width / scale) <= heightIn(within.width)) ?? 1;
    const isReadable = (scale: number) => scale * smallestText(sizes) >= READABLE;
    if (isReadable(unbroken)) return unbroken;
    return fits.findLast(isReadable) ?? fits[0] ?? 1;
}

/** The room for a picture, or for a column of one, so that its text is as large as there is place for. */
export function roomFor(sizes: Sizes, heightIn: HeightIn, within: Size = ROOM): Room {
    const scale = scaleOf(sizes, heightIn, within);
    const [width, height] = [within.width / scale, within.height / scale];
    return { scale, width, height, top: Math.max(0, (height - heightIn(width)) / 2), sizes };
}
