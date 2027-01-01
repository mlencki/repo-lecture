import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { id, rules } from '../parts/rules.ts';

export function endOf(end: string): { table: string; field?: string } {
    const dot = end.indexOf('.');
    return dot < 0 ? { table: end } : { table: end.slice(0, dot), field: end.slice(dot + 1) };
}

export const schema = z
    .strictObject({
        type: z.literal('schema'),
        tables: z
            .array(
                z.strictObject({
                    id,
                    name: z.string().min(1).max(22),
                    fields: z
                        .array(
                            z.strictObject({
                                // A name and its type share one line of a card in the monospace font.
                                name: mono(16).min(1),
                                type: mono(12).min(1).optional(),
                                key: z.boolean().optional().describe('The field that identifies a row.'),
                            }),
                        )
                        .min(1)
                        .max(9)
                        .describe('Only the relevant ones, not all.'),
                }),
            )
            .min(2)
            .max(4)
            .describe('Side by side in this order: put related tables next to each other.'),
        relations: z
            .array(
                z.strictObject({
                    from: z.string().min(1).describe('The field that points: "table.field", by the id of the table.'),
                    to: z.string().min(1).describe('A "table.field", or the id of a table alone.'),
                }),
            )
            .max(5)
            .optional(),
    })
    .superRefine(
        rules(({ tables, relations }, { issue, unique, known }) => {
            const ids = tables.map((table) => table.id);
            unique(ids, ['tables']);
            for (const [index, table] of tables.entries())
                unique(
                    table.fields.map((field) => field.name),
                    ['tables', index, 'fields'],
                    'name',
                );
            for (const [index, relation] of (relations ?? []).entries())
                for (const side of ['from', 'to'] as const) {
                    const { table, field } = endOf(relation[side]);
                    const path = ['relations', index, side];
                    known(table, ids, 'table', ...path);
                    if (side === 'from' && field === undefined) issue('the field that points: "table.field"', ...path);
                    const fields = tables.find((each) => each.id === table)?.fields;
                    if (field !== undefined && fields && !fields.some((each) => each.name === field))
                        issue(`the table "${table}" has no field "${field}"`, ...path);
                }
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'How is the data structured?',
    use: 'The tables of a database, or the types a module passes around: their fields and the references between them. The tables appear one by one with the voice, followed by the relations. Take names and types from migrations or type definitions.',
    avoid: 'For rows of example values, use `table`. For one record that changes on its way, use `journey`.',
    example: {
        type: 'schema',
        tables: [
            {
                id: 'cart',
                name: 'cart',
                fields: [
                    { name: 'userId', type: 'id', key: true },
                    { name: 'items', type: 'item[]' },
                ],
            },
            {
                id: 'order',
                name: 'order',
                fields: [
                    { name: 'id', type: 'number', key: true },
                    { name: 'userId', type: 'id' },
                    { name: 'items', type: 'item[]' },
                    { name: 'total', type: 'number' },
                    { name: 'paid', type: 'boolean' },
                ],
            },
            {
                id: 'item',
                name: 'item',
                fields: [
                    { name: 'price', type: 'number' },
                    { name: 'count', type: 'number' },
                ],
            },
        ],
        relations: [
            { from: 'order.userId', to: 'cart.userId' },
            { from: 'order.items', to: 'item' },
            { from: 'cart.items', to: 'item' },
        ],
    },
};
