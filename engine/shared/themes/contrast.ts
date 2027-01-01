import type { Theme } from './theme.ts';

export const contrast: Theme = {
    id: 'contrast',
    name: 'High contrast',
    scheme: 'dark',
    tokens: {
        ground: '#000000',
        panel: '#0a0a0a',
        lit: '#1f1f1f',
        ink: '#ffffff',
        'ink-muted': '#d6d6d6',
        'ink-dim': '#9a9a9a',
        accent: '#ffd60a',
        rule: '#5a5a5a',
        'code-keyword': '#ff9d7a',
        'code-function': '#7cc7ff',
        'code-string': '#9be28f',
        'code-number': '#ffd479',
        'code-comment': '#bdbdbd',
        'code-plain': '#ffffff',
    },
};
