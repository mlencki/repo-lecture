// Nothing else names a colour or asks which theme is on. A new theme is a file here and a line in index.ts.
export const TOKENS = [
    'ground',
    'panel',
    'lit',
    'ink',
    'ink-muted',
    'ink-dim',
    'accent',
    'rule',
    'code-keyword',
    'code-function',
    'code-string',
    'code-number',
    'code-comment',
    'code-plain',
] as const;
export type Token = (typeof TOKENS)[number];

export type Theme = {
    /** Kept in addresses and saved choices. */
    id: string;
    name: string;
    scheme: 'dark' | 'light';
    tokens: Record<Token, string>;
};
