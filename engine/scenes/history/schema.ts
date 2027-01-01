import { z } from 'zod';
import type { Hooks } from '../hooks.ts';
import type { Meta } from '../meta.ts';
import { said } from '../parts/cues.ts';
import { rules } from '../parts/rules.ts';

export const schema = z
    .strictObject({
        type: z.literal('history'),
        path: z.string().min(1).describe('A file or a folder of the target.'),
        moments: z
            .array(
                z.strictObject({
                    day: z.iso.date().describe('As in 2026-03-31.'),
                    label: z.string().min(1).max(60).describe('What changed, in your words.'),
                    commit: z
                        .string()
                        .regex(/^[0-9a-f]{7,40}$/, 'the hash of a commit, at least 7 characters')
                        .optional()
                        .describe('Left out only when git does not know it.'),
                    said,
                }),
            )
            .min(2)
            .max(5)
            .describe('In order of time.'),
        at: z.int().min(1).optional().describe('The moment being discussed, counted from 1.'),
    })
    .superRefine(
        rules(({ moments, at }, { issue, counted }) => {
            for (const [index, { day }] of moments.entries())
                if (index > 0 && day < moments[index - 1].day)
                    issue('it is before the moment before it', 'moments', index, 'day');
            if (moments.length > 1 && moments[0].day === moments.at(-1)?.day)
                issue('all of them are on one day', 'moments');
            counted(at, moments.length, 'moment', 'at');
        }),
    );

export const hooks: Hooks<z.infer<typeof schema>> = {
    listed: ({ moments }) => moments,
    // Without git the moments are the author's own words.
    measured: ({ moments }) => moments.every(({ commit }) => commit),
    // With git, each moment names a commit that touched the path on that day.
    errors({ path, moments }, { refusals, commitsOf }) {
        // The history of a path that may not be shown is not looked at.
        const refused = refusals([path], { allowFolders: true });
        if (refused.length) return refused;
        const commits = commitsOf(path);
        return moments.flatMap(({ commit, day }) => {
            if (!commit)
                return commits ? [`the moment of ${day} names no commit, and git knows the history of ${path}`] : [];
            const found = commits?.find(({ hash }) => hash.startsWith(commit));
            if (!found) return [`no commit ${commit} touched ${path}`];
            return found.day === day ? [] : [`the commit ${commit} is of ${found.day}, not of ${day}`];
        });
    },
    film({ path }, { histories }, { historyOf }) {
        const life = path in histories ? null : historyOf(path);
        if (life) histories[path] = life;
    },
};

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Architecture',
    question: 'How did it become like this?',
    use: 'Code that is explained by its past. The tool shows from Git how often it changed, and you name the turning points.',
    avoid: 'For the change itself, use `diff`. For what happens while the code runs, use `timeline`.',
    example: {
        type: 'history',
        path: 'src/orders',
        moments: [
            { day: '2025-02-10', label: 'The first order: a cart and a total' },
            { day: '2025-06-02', label: 'An empty cart is refused' },
            { day: '2025-11-20', label: 'The order is made before the charge' },
        ],
    },
};
