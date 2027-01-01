import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

const cell = z.string().max(22);

export const schema = z
    .strictObject({
        type: z.literal('query'),
        query: mono(120).min(1).describe('In one line.'),
        does: z.enum(['reads', 'deletes', 'changes']).default('reads'),
        columns: z.array(cell.min(1)).min(1).max(5),
        rows: z.array(z.array(cell)).min(1).max(7).describe('Example data. Say that it is made up.'),
        takes: z.array(z.int().min(1)).max(7).describe('The rows it takes, counted from 1.'),
        gives: z
            .strictObject({
                columns: z.array(cell.min(1)).min(1).max(3),
                rows: z
                    .array(z.strictObject({ from: z.array(z.int().min(1)).min(1).max(7), cells: z.array(cell) }))
                    .min(1)
                    .max(7),
            })
            .optional()
            .describe('The result, each row with the rows it is made `from`: for groups and sums.'),
    })
    .superRefine(
        rules(({ columns, rows, takes, gives }, { issue }) => {
            for (const [index, row] of rows.entries())
                if (row.length !== columns.length) issue('a cell for every column', 'rows', index);
            for (const [index, row] of takes.entries())
                if (row > rows.length) issue('there is no such row', 'takes', index);
            if (gives && columns.length > 4) issue('beside a result at most 4 columns fit', 'columns');
            for (const [index, { from, cells }] of gives?.rows.entries() ?? []) {
                if (cells.length !== gives?.columns.length)
                    issue('a cell for every column', 'gives', 'rows', index, 'cells');
                if (from.some((row) => !takes.includes(row)))
                    issue('made from a row the query does not take', 'gives', 'rows', index, 'from');
            }
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What does this query do to the rows?',
    use: 'A condition that matches too many rows or too few, a delete, a grouping.',
    avoid: 'For the structure of the tables, use `schema`. For how a value gets into the query, use `template`.',
    example: {
        type: 'query',
        query: 'SELECT user, SUM(total) FROM orders WHERE paid GROUP BY user',
        columns: ['user', 'total', 'paid'],
        rows: [
            ['7', '24', 'yes'],
            ['7', '8', 'yes'],
            ['9', '16', 'no'],
            ['9', '40', 'yes'],
        ],
        takes: [1, 2, 4],
        gives: {
            columns: ['user', 'sum'],
            rows: [
                { from: [1, 2], cells: ['7', '32'] },
                { from: [4], cells: ['9', '40'] },
            ],
        },
    },
};
