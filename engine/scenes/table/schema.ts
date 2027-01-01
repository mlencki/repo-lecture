import { z } from 'zod';
import type { Meta } from '../meta.ts';

export const schema = z
    .strictObject({
        type: z.literal('table'),
        columns: z.array(z.string().min(1).max(24)).min(2).max(5).describe('The headings.'),
        rows: z
            .array(z.array(z.string().max(40)))
            .min(1)
            .max(7)
            .describe('Each row has a cell for every column.'),
        mark: z.array(z.int().min(1)).min(1).max(7).optional().describe('The highlighted rows, counted from 1.'),
    })
    .refine((table) => table.rows.every((row) => row.length === table.columns.length), {
        error: 'every row needs a cell for every column',
        path: ['rows'],
    })
    .refine((table) => (table.mark ?? []).every((row) => row <= table.rows.length), {
        error: 'a marked row is not in the table',
        path: ['mark'],
    });

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'How do these cases compare?',
    use: 'A few cases with the same properties: statuses, settings, roles, environments. Keep the scene over several segments and move `mark` to the row being discussed.',
    avoid: 'For a database table with its columns and relations, use `schema`. For only two things, use `compare`.',
    example: {
        type: 'table',
        columns: ['Status', 'Meaning', 'Sent when'],
        rows: [
            ['201', 'Created', 'The order was made and paid'],
            ['422', 'Cannot be carried out', 'The cart is empty'],
        ],
        mark: [2],
    },
};
