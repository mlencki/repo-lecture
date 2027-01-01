import type { Film } from '../../shared/lesson/film.ts';
import { ROOM } from './room.ts';

/** The room over the map, its width, and where the list beside it begins. */
export const [HEAD, MAP, LIST] = [56, 380, 520];

type Shape = NonNullable<Film['shapes']>[string];

/**
 * A file from far away: the height of a line, its top, its lines as one path of strokes, and where a stretch of
 * lines lies.
 */
export function mapOf(shape: Shape) {
    const high = ROOM.height - HEAD;
    const pitch = Math.min(24, high / Math.max(1, shape.length));
    const top = HEAD + (high - pitch * shape.length) / 2;
    // The longest line reaches across the map; one of more than a hundred characters is cut at its edge.
    const wide = shape.reduce((most, [, length]) => Math.min(100, Math.max(most, length)), 40);
    const x = (characters: number) => 12 + (Math.min(wide, characters) / wide) * (MAP - 24);
    // One stroke for each line that has something on it. An empty one is only its distance.
    const strokes = shape
        .map(([indent, length], index) =>
            length > indent
                ? `M${x(indent).toFixed(1)} ${(top + (index + 0.5) * pitch).toFixed(2)}H${Math.max(x(indent) + 2, x(length)).toFixed(1)}`
                : '',
        )
        .join('');
    // Seen from so far away a line may be thinner than a pixel.
    const bandOf = ([first, last]: [number, number]) => {
        const start = top + (first - 1) * pitch;
        return { top: start, bottom: Math.max(start + 3, top + last * pitch) };
    };
    return { pitch, top, strokes, bandOf };
}
type Band = { top: number; bottom: number };

/** The outline of a stretch of the map and of the way from it to its entry in the list. */
export const reachOf = ({ top, bottom }: Band, entry: Band): string =>
    `M4 ${top}H${MAP}C${MAP + 70} ${top} ${LIST - 70} ${entry.top} ${LIST} ${entry.top}V${entry.bottom}C${LIST - 70} ${entry.bottom} ${MAP + 70} ${bottom} ${MAP} ${bottom}H4Z`;

/** What a film keeps of a file for its map. */
export const shapeOf = (lines: string[]): Shape =>
    lines.map((line) => [line.length - line.trimStart().length, line.trimEnd().length]);
