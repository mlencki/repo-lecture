import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { said } from '../parts/cues.ts';

const PICTURES: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
};
const PICTURE = new RegExp(`(${Object.keys(PICTURES).join('|').replaceAll('.', '\\.')})$`, 'i');
const SOME = `a picture: ${Object.keys(PICTURES).join(', ')}`;
const share = z.number().min(5).max(95);

export const schema = z
    .strictObject({
        type: z.literal('picture'),
        file: z.string().regex(PICTURE, SOME).describe('A path inside the target, of at most 1 MB.'),
        shows: z.string().min(1).max(90).describe('What it shows, and where it comes from.'),
        spots: z
            .array(z.strictObject({ x: share, y: share, label: z.string().min(1).max(40), said }))
            .max(5)
            .default([])
            .describe('Places on the picture, in percent from its left and its top.'),
        label: z.string().min(1).max(28).optional().describe('Its name under it, among others.'),
        others: z
            .array(z.strictObject({ file: z.string().regex(PICTURE, SOME), label: z.string().min(1).max(28) }))
            .max(9)
            .default([])
            .describe('More pictures beside it, instead of `spots`.'),
        at: z
            .int()
            .min(1)
            .optional()
            .describe('The spot or the image being discussed. Without it, they appear one by one.'),
    })
    .refine(({ spots, others, at }) => at === undefined || at <= (others.length ? others.length + 1 : spots.length), {
        error: 'there is no such place',
        path: ['at'],
    })
    .refine(({ spots, others }) => !spots.length || !others.length, {
        error: 'several pictures have no places pointed out',
        path: ['spots'],
    })
    .refine(({ label, others }) => (label === undefined) === !others.length, {
        error: 'a name is for one picture among others',
        path: ['label'],
    });

export const filesOf = ({ file, others }: { file: string; others: { file: string }[] }): string[] => [
    file,
    ...others.map((other) => other.file),
];

export const hooks: Hooks<z.infer<typeof schema>> = {
    listed: ({ spots }) => spots,
    errors: (scene, { pictureRefusal }) => filesOf(scene).flatMap((file) => pictureRefusal(file) ?? []),
    film(scene, { pictures }, { pictureOf }) {
        for (const file of filesOf(scene)) {
            if (file in pictures) continue;
            const { data, ...size } = pictureOf(file);
            pictures[file] = {
                ...size,
                data: `data:${PICTURES[file.slice(file.lastIndexOf('.')).toLowerCase()]};base64,${data}`,
            };
        }
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'What does it look like in the images of the project?',
    use: 'An image the target already has: a diagram, a screenshot, or up to ten small images side by side. Look at it first, and say so if it is out of date.',
    avoid: 'If a scene can draw it from the code, use that scene: it follows the theme and is checked against the code.',
    example: {
        type: 'picture',
        file: 'docs/shop.svg',
        shows: 'The shop as its authors drew it',
        spots: [
            { x: 37, y: 13, label: 'every request comes in here' },
            { x: 70, y: 67, label: 'the only part that takes money' },
        ],
    },
};
