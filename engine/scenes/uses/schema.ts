import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file } from '../parts/excerpt.ts';
import { shapeOf } from '../parts/filemap.ts';
import { rules } from '../parts/rules.ts';

/** The lines on which a name stands by itself, counted from 1: not as a part of a longer name. */
export function linesWith(name: string, lines: string[]): number[] {
    const whole = new RegExp(`(?<![\\p{L}\\p{N}_$])${name.replace(/[$]/g, '\\$&')}(?![\\p{L}\\p{N}_$])`, 'u');
    return lines.flatMap((line, index) => (whole.test(line) ? [index + 1] : []));
}

/** Under what name the film keeps where a name stands in a file. */
export const usesKey = ({ name, file }: { name: string; file: string }) => `${name} in ${file}`;

export const schema = z
    .strictObject({
        type: z.literal('uses'),
        file,
        name: z
            .string()
            .regex(/^[\p{L}_$][\p{L}\p{N}_$]{0,31}$/u, 'one name: letters, digits, _ and $')
            .describe('A variable, a function, a field.'),
        sets: z.array(z.int().min(1)).max(20).default([]).describe('Of those lines, the ones that give it a value.'),
        parts: z
            .array(z.strictObject({ name: z.string().min(1).max(32), from: z.int().min(1), to: z.int().min(1) }))
            .min(2)
            .max(6)
            .describe('Parts of the file, from the top, without overlaps.'),
        at: z.int().min(1).optional().describe('The part being discussed.'),
    })
    .superRefine(
        rules(({ parts, at }, { issue, counted }) => {
            for (const [index, { from, to }] of parts.entries()) {
                const path = ['parts', index];
                if (to < from) issue('the last line is before the first', ...path);
                else if (index > 0 && from <= parts[index - 1].to)
                    issue('it begins before the part above it ends', ...path);
            }
            counted(at, parts.length, 'part', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    // Which lines set the name is said by the author; without that all of the picture is counted by the tool.
    measured: ({ sets }) => !sets.length,
    errors({ file, name, sets, parts }, { linesOf }) {
        const lines = linesOf(file);
        if (typeof lines === 'string') return [lines];
        const found = linesWith(name, lines);
        const past = parts
            .filter(({ to }) => to > lines.length)
            .map((part) => `"${part.name}" ends after the last line of ${file}, which has ${lines.length}`);
        if (!found.length) return [...past, `${name} stands nowhere in ${file}`];
        return [
            ...past,
            ...sets
                .filter((line) => !found.includes(line))
                .map((line) => `${name} does not stand on line ${line} of ${file}`),
        ];
    },
    film(scene, { shapes, uses }, { linesOf }) {
        const lines = linesOf(scene.file);
        shapes[scene.file] ??= shapeOf(lines);
        uses[usesKey(scene)] ??= linesWith(scene.name, lines);
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'Where is this name used, and where is it not?',
    use: 'A value that is set but never read, or is missing where you would expect it: that part shows "nowhere".',
    avoid: 'For the purpose of the parts of a file, use `outline`. Note that a name in a comment counts as a use.',
    example: {
        type: 'uses',
        file: 'src/orders/create.js',
        name: 'cart',
        sets: [6],
        parts: [
            { name: 'What it needs', from: 1, to: 3 },
            { name: 'The cart, or the end', from: 5, to: 9 },
            { name: 'The order and the charge', from: 10, to: 13 },
        ],
    },
};
