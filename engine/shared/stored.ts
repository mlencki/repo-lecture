// Lessons are watched for years while the tool changes, so each file has the number of the format it was written
// in; without one it is of format 1. A new format is needed only when this tool could no longer read the old files,
// or the tool before the new ones: a field renamed, removed or given another meaning, inside a scene too (then for
// the film and the lesson). A new kind of scene and an optional field need none.
import { MadeByNewerTool, Refused } from './refused.ts';

type Content = Record<string, unknown>;
type FormatStep = (old: Content) => Content;

/**
 * The steps from each format to the next. An agent may leave the number out, so a step leaves what already has the
 * new shape.
 */
export const FORMAT_STEPS = {
    film: [] as FormatStep[],
    lesson: [] as FormatStep[],
    course: [] as FormatStep[],
    profile: [] as FormatStep[],
    map: [] as FormatStep[],
    programme: [] as FormatStep[],
    progress: [] as FormatStep[],
};
export type StoredKind = keyof typeof FORMAT_STEPS;

const currentFormat = (kind: StoredKind): number => FORMAT_STEPS[kind].length + 1;

export function toCurrentFormat(kind: StoredKind, value: unknown, prefix = ''): unknown {
    // The schema says what is wrong with it.
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
    const { format = 1, ...content } = value as Content;
    if (typeof format !== 'number' || !Number.isInteger(format) || format < 1)
        throw new Refused(`${prefix}format: a whole number from 1`);
    if (format > currentFormat(kind)) throw new MadeByNewerTool(prefix);
    return FORMAT_STEPS[kind].slice(format - 1).reduce((old: Content, step) => step(old), content);
}

/** Format 1 is written without its number. */
export const withFormatNumber = <Value extends object>(kind: StoredKind, value: Value): Value =>
    currentFormat(kind) === 1 ? value : { format: currentFormat(kind), ...value };
