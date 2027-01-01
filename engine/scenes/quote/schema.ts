import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';

export const schema = z.strictObject({
    type: z.literal('quote'),
    text: z.string().min(1).max(280).describe('The exact words, without quotation marks.'),
    source: z.string().min(1).max(60).describe('Who or where: a commit and its date, an issue, a comment.'),
    about: z.string().min(1).max(100).optional().describe('The file of the target it is about.'),
});

export const hooks: Hooks<z.infer<typeof schema>> = {
    errors: ({ about }, { refusals }) => refusals(about ? [about] : []),
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Teaching',
    question: 'Why was it decided this way?',
    use: 'When the authors of a decision wrote down the reason: a commit message, an issue, a comment. The voice explains what it means for the code and does not read it out.',
    avoid: 'Never invent or edit a quotation. For your own key sentence, use `summary`.',
    example: {
        type: 'quote',
        text: 'An order is a copy of the cart at this moment, with a number and a total.',
        source: 'a comment above orders.create',
        about: 'src/orders/store.js',
    },
};
