import { z } from 'zod';
import type { Meta } from '../meta.ts';

export const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export const schema = z.strictObject({
    type: z.literal('links'),
    heading: z.string().min(1).max(50).default('To read more'),
    links: z
        .array(
            z.strictObject({
                title: z.string().min(1).max(70).describe('The name of the page.'),
                url: z
                    .url({ protocol: /^https$/, error: 'a whole address that begins with https://' })
                    .max(300)
                    .refine(
                        (url) => URL.canParse(url) && !new URL(url).username && !new URL(url).password,
                        'an address without a name or a password in it',
                    )
                    .refine(
                        (url) => !URL.canParse(url) || siteOf(url).length <= 40,
                        'the name of the site is too long to be shown',
                    ),
                why: z
                    .string()
                    .min(1)
                    .max(90)
                    .optional()
                    .describe('What the viewer will find there that this lesson does not cover.'),
            }),
        )
        .min(1)
        .max(5),
});

export const meta: Meta<z.input<typeof schema>> = {
    group: 'Opening and closing',
    question: 'Where can I read more?',
    use: 'Resources the viewer may want next: documentation, a specification, the issue where something was decided. Use only URLs you have opened or that appear in the target.',
    avoid: 'For files of the target, use `summary`. Never give a URL from memory or one of a private system.',
    example: {
        type: 'links',
        heading: 'To read more',
        links: [
            {
                title: 'Express: routing',
                url: 'https://expressjs.com/en/guide/routing.html',
                why: 'How a path and a method are matched to a handler.',
            },
            {
                title: 'RFC 9110: 422 Unprocessable Content',
                url: 'https://www.rfc-editor.org/rfc/rfc9110.html#name-422-unprocessable-content',
                why: 'What exactly the answer to an empty cart says.',
            },
        ],
    },
};
