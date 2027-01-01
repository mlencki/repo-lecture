import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('domino'),
        links: z
            .array(
                z.strictObject({
                    label: z.string().min(1).max(44).describe('A statement that depends on the one before.'),
                    falls: z.string().min(1).max(44).optional().describe('What is true once it has fallen.'),
                }),
            )
            .min(3)
            .max(6),
        gone: z.int().min(1).optional().describe('The one removed, counted from 1: it and all after it fall.'),
    })
    .superRefine(
        rules(({ links, gone }, { issue }) => {
            if (gone === undefined) return;
            if (gone >= links.length) issue('nothing rests on it: take one before the last', 'gone');
            for (const [index, link] of links.entries())
                if (index >= gone && !link.falls) issue('say what is so when it falls', 'links', index, 'falls');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    continues: ({ links }, before) => JSON.stringify(links) === JSON.stringify(before.links),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Teaching',
    question: 'What breaks if this is removed?',
    use: 'Something small that a lot depends on. Show the row standing, then the same `links` with `gone`: they fall with the voice.',
    avoid: 'For steps that do not depend on each other, use `flow`. Each link must follow from the one before.',
    example: {
        type: 'domino',
        links: [
            { label: 'The empty cart is refused' },
            { label: 'An order has something in it', falls: 'An order may be empty' },
            { label: 'There is a sum to charge', falls: 'The charge is for nothing' },
        ],
        gone: 1,
    },
};
