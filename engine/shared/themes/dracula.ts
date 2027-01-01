import type { Theme } from './theme.ts';

export const dracula: Theme = {
    id: 'dracula',
    name: 'Dracula',
    scheme: 'dark',
    tokens: {
        ground: '#282a36',
        panel: '#21222c',
        lit: '#44475a',
        ink: '#f8f8f2',
        'ink-muted': '#bfc4d8',
        'ink-dim': '#6272a4',
        accent: '#caa8fa',
        rule: '#44475a',
        'code-keyword': '#ff94d1',
        'code-function': '#50fa7b',
        'code-string': '#f1fa8c',
        'code-number': '#caa8fa',
        'code-comment': '#aeb6d0',
        'code-plain': '#f8f8f2',
    },
};
