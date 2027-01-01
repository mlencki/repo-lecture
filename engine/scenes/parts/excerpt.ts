import { z } from 'zod';
import { mostCharacters, spaced, WIDTH } from '../code/layout.ts';
import { columns } from './text.ts';

/** A text drawn as one row: a break in it would push a second one onto the row below. */
const row = z.string().regex(/^[^\r\n]*$/, 'one line, without a break in it');

/**
 * A text of one line in the monospace font, with room for so many characters as it is drawn: a tab is four, a wide
 * one two.
 */
export const mono = (most: number) =>
    row
        .overwrite(spaced)
        .max(most)
        .refine((text) => columns(text) <= most, {
            error: `at most ${most} characters, a wide one (East Asian, a picture) counted as two`,
        });

/** A line of code that is given by the lesson: it is drawn, and held to the panel, as a line of a file is. */
export const codeLine = row.refine((line) => columns(spaced(line)) <= mostCharacters(WIDTH.alone), {
    error: `at most ${mostCharacters(WIDTH.alone)} characters wide, a tab counted as four`,
});

export const place = z
    .string()
    .min(1)
    .overwrite((path) =>
        path
            .split('/')
            .filter((name) => name !== '' && name !== '.')
            .join('/'),
    );
export const within = (path: string, folder: string): boolean => path === folder || path.startsWith(`${folder}/`);

export const file = z.string().min(1).describe('A path inside the target.');
/** Each scene says in its own words which lines these are. */
export const lines = z.tuple([z.int().min(1), z.int().min(1)]);
