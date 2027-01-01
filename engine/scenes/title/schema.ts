import { z } from 'zod';
import type { Meta } from '../meta.ts';

export const schema = z.strictObject({
    type: z.literal('title'),
    heading: z.string().min(1).max(80).optional().describe('Shown instead of the title of the lesson.'),
    points: z.array(z.string().min(1).max(90)).min(1).max(4),
});

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Opening and closing',
    question: 'What is this lesson about?',
    use: 'The first segment of a lesson, with two to four things it will show.',
    avoid: 'Not in the middle of a lesson. A new part of the same lesson needs no title, only its first picture.',
    example: {
        type: 'title',
        points: ['One handler, four steps', 'What stops an empty cart', 'When the money is taken'],
    },
};
