import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';

export const schema = z.strictObject({
    type: z.literal('summary'),
    points: z.array(z.string().min(1).max(90)).min(1).max(5),
    files: z.array(z.string().min(1)).max(4).default([]),
});

export const hooks: Hooks<z.infer<typeof schema>> = {
    errors: ({ files }, { refusals }) => refusals(files),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Opening and closing',
    question: 'What should I remember from this lesson?',
    use: 'The last segment: two to five things to remember, and the files covered in the lesson.',
    avoid: 'Do not list everything that was said, or include a point the lesson did not show.',
    example: {
        type: 'summary',
        points: ['An empty cart never reaches payment', 'Money is taken last'],
        files: ['src/orders/create.js'],
    },
};
