import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';
import { columns } from '../parts/text.ts';

const MOST = 100;
const SLOT = /\{\{(\w{1,16})\}\}/g;

export type Piece = { text: string; slot?: string };
/** A template in pieces: what stands in it, and its slots; with values, each slot holds its own. */
export function piecesOf(template: string, fill?: Record<string, string>): Piece[] {
    return template.split(SLOT).flatMap((text, index): Piece[] => {
        const isSlot = index % 2 === 1;
        if (isSlot) return [{ text: fill ? (fill[text] ?? '') : text, slot: text }];
        return text ? [{ text }] : [];
    });
}

export const schema = z
    .strictObject({
        type: z.literal('template'),
        template: mono(MOST).describe('Each gap as `{{name}}`: `WHERE id = {{id}}`.'),
        fill: z.record(z.string(), mono(60)).describe('A value for each gap.'),
        code: mono(60).min(1).optional().describe('The part of a value that is no longer read as a value.'),
        means: z.string().min(1).max(100).optional().describe('What the result says to whoever reads it.'),
    })
    .superRefine(
        rules(({ template, fill, code }, { issue }) => {
            const slots = [...template.matchAll(SLOT)].map(([, name]) => name);
            if (!slots.length || slots.length > 3) issue('one to three gaps, each as {{name}}', 'template');
            if (new Set(slots).size !== slots.length) issue('each gap has its own name', 'template');
            if ([...slots].sort().join() !== Object.keys(fill).sort().join())
                issue(`a value for each gap and no other: ${slots.join(', ')}`, 'fill');
            if (piecesOf(template, fill).reduce((sum, { text }) => sum + columns(text), 0) > MOST)
                issue(`the result is longer than ${MOST} characters`, 'fill');
            if (code && !Object.values(fill).some((value) => value.includes(code)))
                issue('it stands in none of the values', 'code');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ template }, before) => template === before.template,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What text do we get with this value?',
    use: 'Text built from values: a query, a URL, HTML, a command. Show one scene with an ordinary value, then one with a value that breaks out of its placeholder.',
    avoid: 'For what a query does to the rows, use `query`. For the parts of a fixed line, use `anatomy`.',
    example: {
        type: 'template',
        template: 'The cart of {{user}} costs {{total}}',
        fill: { user: 'user 7', total: '24' },
        means: 'One sentence, with both values in their places',
    },
};
