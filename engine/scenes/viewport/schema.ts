import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { mono } from '../parts/excerpt.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('viewport'),
        whole: z.string().min(1).max(24).describe('The name of the long thing.'),
        part: z.string().min(1).max(24).describe('The name of the visible part.'),
        items: z.array(mono(44)).min(4).max(60).describe('All items, one line each, counted from 0.'),
        size: z.int().min(2).max(10).describe('How many are visible.'),
        from: z.int().min(0).describe('The first visible item. Keep the rest and change `from`: the window slides.'),
        at: z.int().min(0).optional().describe('The item being discussed. It must be visible.'),
        adds: z
            .literal(true)
            .optional()
            .describe('With `at`: shows the sum: where the part begins, and the place in it.'),
    })
    .superRefine(
        rules(({ items, size, from, at, adds }, { issue }) => {
            if (adds && at === undefined) issue('it adds up nothing without `at`', 'adds');
            if (size >= items.length) issue('all of it is seen', 'size');
            if (from + size > items.length) issue('it goes past the end', 'from');
            if (at !== undefined && (at < from || at >= from + size)) issue('it is not seen there', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ items, size, whole }, before) =>
        whole === before.whole && size === before.size && JSON.stringify(items) === JSON.stringify(before.items),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Data',
    question: 'Which part of it is visible?',
    use: 'A window that moves over something long: a page of results, a scrolled list, a time window, a batch.',
    avoid: 'For a few values, use `cells`. For positions and sizes, use `space`.',
    example: {
        type: 'viewport',
        whole: 'all orders',
        part: 'the page',
        items: ['#1 mug', '#2 pen', '#3 mug, pen', '#4 cup', '#5 pen', '#6 mug', '#7 cup, cup', '#8 pen'],
        size: 3,
        from: 2,
        at: 3,
    },
};
