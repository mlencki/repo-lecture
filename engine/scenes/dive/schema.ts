import { z } from 'zod';
import { WIDTH, windowed } from '../code/layout.ts';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { file, lines } from '../parts/excerpt.ts';

export const schema = z.strictObject({
    type: z.literal('dive'),
    file,
    lines: lines.describe('The lines around the call, at most 15.'),
    call: z.string().min(1).max(60).describe('The call as it is written on one of those lines.'),
    into: z.strictObject({ file, lines: lines.describe('What runs there, at most 15 lines.') }),
    at: z
        .int()
        .min(1)
        .max(2)
        .optional()
        .describe('1: before the call. 2: inside. Without it: goes in while the voice speaks.'),
});

export const hooks: Hooks<z.infer<typeof schema>> = {
    excerpts: (scene) => [scene, scene.into].map(({ file, lines }) => windowed(file, lines, WIDTH.withPath)),
    errors({ file, lines: [first, last], call }, { linesOf }) {
        const lines = linesOf(file);
        // A file that is not shown is said of the excerpt.
        if (typeof lines === 'string' || lines.slice(first - 1, last).some((line) => line.includes(call))) return [];
        return [`"${call}" is not on lines ${first} to ${last} of ${file}`];
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Code',
    question: 'What happens inside this call?',
    use: 'Following a call into its code without losing the context. Repeat the same scene with `at` 1 to come back out.',
    avoid: 'For two places that are only related, use `pair`. For a whole chain of calls, start with a `sequence` or `stack`.',
    example: {
        type: 'dive',
        file: 'src/orders/create.js',
        lines: [10, 12],
        call: 'orders.create(cart)',
        into: { file: 'src/orders/store.js', lines: [5, 8] },
    },
};
