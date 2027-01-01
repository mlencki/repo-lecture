import type { z } from 'zod';
import { Refused } from '../shared/refused.ts';

export const schemaProblems = (error: z.ZodError, whole = 'the document'): string[] =>
    error.issues.map(({ path, message }) => `${placeOf(path) || whole}: ${message}`);

const placeOf = (path: PropertyKey[]): string =>
    path.join('.').replace(/^segments\.(\d+)(\.?)/, (_, index, more) => `segment ${Number(index) + 1}${more && ': '}`);

/** The message of Zod is a list over many lines, and only the first line of an error is shown. */
export function parseOrRefuse<Shape>(schema: z.ZodType<Shape>, value: unknown, prefix = ''): Shape {
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new Refused(prefix + schemaProblems(parsed.error)[0]);
    return parsed.data;
}
