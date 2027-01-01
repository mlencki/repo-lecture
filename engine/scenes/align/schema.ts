import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { sameBut } from '../parts/before.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';
import { columns } from '../parts/text.ts';

export const widthsOf = (pieces: string[][]) =>
    pieces.map((column) => Math.max(1, ...column.map((text) => columns(text))));

export const schema = z
    .strictObject({
        type: z.literal('align'),
        layers: z.array(z.string().min(1).max(20)).min(2).max(4).describe('The names of the forms, from the top.'),
        columns: z
            .array(z.array(mono(10)).min(2).max(4))
            .min(2)
            .max(24)
            .describe('Each piece in every form: `["⇥", "·······", "0000000"]`. An empty text: nothing stands there.'),
        lit: z.array(z.int().min(1)).max(24).default([]).describe('The highlighted columns, counted from 1.'),
        note: z.string().min(1).max(100).optional(),
    })
    .superRefine(
        rules(({ layers, columns, lit }, { issue }) => {
            for (const [index, column] of columns.entries())
                if (column.length !== layers.length) issue('one text for every form', 'columns', index);
            for (const [index, column] of lit.entries())
                if (column > columns.length) issue('there is no such column', 'lit', index);
            const wide = widthsOf(columns).reduce((sum, width) => sum + width, 0);
            if (wide > 44) issue(`${wide} characters wide: at most 44 fit`, 'columns');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: (scene, before) => sameBut(scene, before, 'lit', 'note') !== undefined,
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'Which part here corresponds to which part there?',
    use: 'One text in several forms: source, tokens and output; bytes and characters; a line and its colours. The tool counts the length of each part.',
    avoid: 'For the meaning of each part, use `anatomy`. For a record, use `journey`.',
    example: {
        type: 'align',
        layers: ['what was typed', 'the address', 'the parts'],
        columns: [
            ['a mug', 'a%20mug', 'name'],
            ['=', '=', ''],
            ['2', '2', 'count'],
        ],
        lit: [1],
        note: 'A space takes three characters in an address.',
    },
};
