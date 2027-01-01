import type { Theme } from './theme.ts';

export const paper: Theme = {
    id: 'paper',
    name: 'Paper',
    scheme: 'light',
    tokens: {
        ground: '#f6f4f1',
        panel: '#ffffff',
        lit: '#fff1d6',
        ink: '#211e1b',
        'ink-muted': '#5f5850',
        'ink-dim': '#9a938b',
        accent: '#8f5400',
        rule: '#ddd7cf',
        'code-keyword': '#a83c17',
        'code-function': '#1f5fa8',
        'code-string': '#2f6b3a',
        'code-number': '#7d5100',
        'code-comment': '#6a625a',
        'code-plain': '#2a2622',
    },
};
