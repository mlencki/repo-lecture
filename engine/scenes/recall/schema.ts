import { z } from 'zod';
import { LESSON_ID } from '../../shared/course/words.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';

export const schema = z.strictObject({
    type: z.literal('recall'),
    from: z
        .string()
        .regex(LESSON_ID)
        .describe('The id of the earlier lesson that taught it. The scene shows its title.'),
    question: z.string().min(1).max(120),
    answer: z.string().min(1).max(200).describe('One or two sentences, as that lesson said it.'),
});

export const hooks: Hooks<z.infer<typeof schema>> = {
    errors: ({ from }, { isEarlier }) => (isEarlier(from) ? [] : [`"${from}" is not an earlier lesson of the course`]),
    // The stage shows the title of that lesson, and its id when it cannot be read: its own check says why.
    film({ from }, { earlier }, { titleOf }) {
        const title = titleOf(from);
        if (title !== undefined) earlier[from] = title;
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Exercises',
    asks: true,
    answer: true,
    skip: true,
    question: 'What do I remember from an earlier lesson?',
    use: 'Near the start of a lesson that builds on an earlier one, for the one thing it needs from there. The viewer answers in their head, then presses "I remember" or "I forgot". Say only the question. The next segment (no scene) gives the answer.',
    avoid: 'For something shown in this lesson, use `quiz`. `from` must be a written lesson that comes earlier in the course.',
    example: {
        type: 'recall',
        from: '01-01-an-order',
        question: 'What does the handler answer when the cart is empty?',
        answer: 'An error with status 422. It checks the cart first, so no order is made and nothing is charged.',
    },
};
