import type { Theme } from './theme.ts';

export const nord: Theme = {
    id: 'nord',
    name: 'Nord',
    scheme: 'dark',
    tokens: {
        ground: '#2e3440',
        panel: '#3b4252',
        lit: '#434c5e',
        ink: '#eceff4',
        'ink-muted': '#d8dee9',
        'ink-dim': '#7b88a1',
        accent: '#8fc4d3',
        rule: '#4c566a',
        'code-keyword': '#a9bfd5',
        'code-function': '#8fc4d3',
        'code-string': '#abc496',
        'code-number': '#ceb5c9',
        'code-comment': '#b5bccb',
        'code-plain': '#d8dee9',
    },
};
