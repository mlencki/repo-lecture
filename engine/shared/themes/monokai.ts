import type { Theme } from './theme.ts';

export const monokai: Theme = {
    id: 'monokai',
    name: 'Monokai',
    scheme: 'dark',
    tokens: {
        ground: '#272822',
        panel: '#1e1f1c',
        lit: '#3e3d32',
        ink: '#f8f8f2',
        'ink-muted': '#b8b8a8',
        'ink-dim': '#88846f',
        accent: '#a6e22e',
        rule: '#414339',
        'code-keyword': '#fb7fac',
        'code-function': '#a6e22e',
        'code-string': '#e6db74',
        'code-number': '#ba93ff',
        'code-comment': '#aaa797',
        'code-plain': '#f8f8f2',
    },
};
