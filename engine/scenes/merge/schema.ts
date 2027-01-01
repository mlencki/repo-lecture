import { z } from 'zod';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

const leaf = z.strictObject({ name: mono(14).min(1), value: mono(14).min(1) });
const field = z
    .strictObject({
        name: mono(14).min(1),
        value: mono(14).min(1).optional(),
        inside: z.array(leaf).min(1).max(4).optional().describe('A nested object, instead of `value`.'),
    })
    .refine(({ value, inside }) => (value === undefined) !== (inside === undefined), {
        message: 'give a value, or what is inside',
    });
const side = z.strictObject({ name: z.string().min(1).max(24), fields: z.array(field).min(1).max(6) });

type Field = z.infer<typeof field>;
export type Row = { depth: 0 | 1; name: string; value?: string; state: 'stays' | 'new' | 'replaced' | 'lost' };

export const rowsOf = (fields: Field[], state: Row['state'] = 'stays'): Row[] =>
    fields.flatMap(({ name, value, inside }) => [
        { depth: 0 as const, name, value, state },
        ...(inside ?? []).map((each) => ({ depth: 1 as const, ...each, state })),
    ]);

function stateOver(old: Field[], { name, value }: Field): Row['state'] {
    const before = old.find((each) => each.name === name);
    if (!before) return 'new';
    return before.value === value ? 'stays' : 'replaced';
}

/** What comes of putting one object over another: one level deep, or all the way down. */
export function merged(old: Field[], over: Field[], deep = false): Row[] {
    const rows = old.flatMap((field): Row[] => {
        const by = over.find(({ name }) => name === field.name);
        if (!by) return rowsOf([field]);
        if (deep && field.inside && by.inside)
            return [
                { depth: 0, name: field.name, state: 'stays' },
                ...merged(field.inside, by.inside).map((row) => ({ ...row, depth: 1 as const })),
            ];
        if (JSON.stringify(by) === JSON.stringify(field)) return rowsOf([field]);
        const inside = field.inside ?? [];
        const lost = inside.filter(({ name }) => !by.inside?.some((each) => each.name === name));
        return [
            { depth: 0, name: by.name, value: by.value, state: 'replaced' },
            ...(by.inside ?? []).map((each) => ({ depth: 1 as const, ...each, state: stateOver(inside, each) })),
            ...lost.map((each) => ({ depth: 1 as const, ...each, state: 'lost' as const })),
        ];
    });
    return [
        ...rows,
        ...rowsOf(
            over.filter(({ name }) => !old.some((each) => each.name === name)),
            'new',
        ),
    ];
}

export const schema = z
    .strictObject({
        type: z.literal('merge'),
        old: side.describe('What was there.'),
        over: side.describe('What is put over it.'),
        result: z.string().min(1).max(24).describe('The name of the result, which the tool calculates.'),
        deep: z.literal(true).optional().describe('Objects inside are merged too, not replaced.'),
    })
    .superRefine(
        rules(({ old, over, deep }, { issue, unique }) => {
            for (const [part, { fields }] of Object.entries({ old, over })) {
                const names = (list: { name: string }[]) => list.map(({ name }) => name);
                unique(names(fields), [part, 'fields'], 'name');
                for (const [index, { inside }] of fields.entries())
                    unique(names(inside ?? []), [part, 'fields', index, 'inside'], 'name');
            }
            const most = Math.max(rowsOf(old.fields).length, merged(old.fields, over.fields, deep).length);
            if (most > 12) issue(`${most} lines: at most 12 fit`);
        }),
    );

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'What is the result of merging one into the other?',
    use: 'Settings over defaults, a change applied to a state, a patch applied to a record. The tool marks what is kept, replaced, added and lost.',
    avoid: 'For a record on its way through the code, use `journey`. For code, use `diff`.',
    example: {
        type: 'merge',
        old: {
            name: 'the order',
            fields: [
                { name: 'id', value: '1' },
                { name: 'paid', value: 'false' },
            ],
        },
        over: { name: 'the charge', fields: [{ name: 'paid', value: 'true' }] },
        result: 'the order now',
    },
};
