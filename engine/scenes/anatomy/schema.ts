import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { placesOf, said } from '../parts/cues.ts';
import { mono } from '../parts/excerpt.ts';
import { ROOM } from '../parts/room.ts';
import { rules } from '../parts/rules.ts';
import { ADVANCE, columns } from '../parts/text.ts';

export function measure(text: string, width = ROOM.width): { size: number; each: number } {
    const size = Math.min(48, Math.floor(width / (columns(text) * ADVANCE)));
    return { size, each: size * ADVANCE };
}

// Two marks under the text nearer than this would lie on each other.
const APART = 38;

export const schema = z
    .strictObject({
        type: z.literal('anatomy'),
        text: z.string().min(1).max(90).describe('One line, as it is written.'),
        file: z.string().min(1).optional().describe('The file that contains the line. The check compares them.'),
        parts: z
            .array(z.strictObject({ piece: mono(40).min(1), means: z.string().min(1).max(70), said }))
            .min(2)
            .max(6)
            .describe('Pieces of the text, in its order, each with what it says.'),
        at: z.int().min(1).optional().describe('The piece being discussed, counted from 1.'),
    })
    .superRefine(
        rules(({ text, parts, at }, { issue, counted }) => {
            if (/[\r\n\t]/.test(text)) return issue('one line, without tabs', 'text');
            const places = placesOf(
                text,
                parts.map(({ piece }) => piece),
            );
            const { each } = measure(text);
            const middle = (index: number) =>
                (columns(text.slice(0, places[index])) + columns(parts[index].piece) / 2) * each;
            for (const [index, place] of places.entries())
                if (place < 0)
                    return issue(
                        'this piece does not stand in the text after the piece before it',
                        'parts',
                        index,
                        'piece',
                    );
                else if (index > 0 && middle(index) - middle(index - 1) < APART)
                    issue('too close to the piece before it: take them as one', 'parts', index, 'piece');
            counted(at, parts.length, 'piece', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    listed: ({ parts }) => parts,
    errors({ file, text }, { linesOf }) {
        if (!file) return [];
        const lines = linesOf(file);
        if (typeof lines === 'string') return [lines];
        return lines.some((line) => line.includes(text))
            ? []
            : [`${file} has no line with the text that is taken apart`];
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'What does each part of this line mean?',
    use: 'One dense line where each part has a meaning: a command with options, a regular expression, a query, a type, a cron line.',
    avoid: 'For notes on whole lines, use `annotate`.',
    example: {
        type: 'anatomy',
        text: "return res.status(422).json({ error: 'Cart is empty' });",
        file: 'src/orders/create.js',
        parts: [
            { piece: 'return', means: 'Nothing after this line runs: no order, no charge.' },
            { piece: 'status(422)', means: 'The request was understood and cannot be carried out.' },
            { piece: "{ error: 'Cart is empty' }", means: 'The body: the reason, for whoever called.' },
        ],
    },
};
