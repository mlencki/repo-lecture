import type { Front } from './front.ts';

/** What holds for the page wherever it is served from. */
export const PAGE_POLICY = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
];

/**
 * A second lock: a text of the target that a flaw of the page let in as markup can run nothing and send nothing
 * away.
 */
export const pageHeaders = (front?: Front): Map<string, string> =>
    new Map([
        ['content-security-policy', policyFor(front?.allows)],
        ['x-content-type-options', 'nosniff'],
        ['referrer-policy', 'same-origin'],
        ['page-version', front?.version ?? ''],
    ]);

const policyFor = (allows: Front['allows']): string =>
    [
        ...PAGE_POLICY.map((rule) => (allows && rule.startsWith('style-src') ? `${rule} ${allows.styles}` : rule)),
        ...(allows ? [`worker-src ${allows.workers}`] : []),
        // Ignored in a document, so only a header can say it.
        "frame-ancestors 'none'",
    ].join('; ');
