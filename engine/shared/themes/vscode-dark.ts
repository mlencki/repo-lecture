import type { Theme } from './theme.ts';

export const vscodeDark: Theme = {
    id: 'vscode-dark',
    name: 'VS Code Dark',
    scheme: 'dark',
    tokens: {
        ground: '#1e1e1e',
        panel: '#252526',
        lit: '#37373d',
        ink: '#e7e7e7',
        'ink-muted': '#b4b4b4',
        'ink-dim': '#808080',
        accent: '#4daafc',
        rule: '#3c3c3c',
        'code-keyword': '#66a6da',
        'code-function': '#dcdcaa',
        'code-string': '#cf9279',
        'code-number': '#b5cea8',
        'code-comment': '#80ad6c',
        'code-plain': '#d4d4d4',
    },
};
