import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ROOT } from './helpers.ts';

// A scene is drawn from its data and the time alone, so that the same moment always gives the same picture,
// live and in a video. These are the ways a picture could come to depend on anything else: a clock or a wait, what
// it kept from the frame before, what it measured on the page, and a style that moves by itself.
const FORBIDDEN = new RegExp(
    [
        String.raw`\b(Date|performance|setTimeout|setInterval|requestAnimationFrame|fetch)\b|Math\.random`,
        String.raw`\b(useEffect|useLayoutEffect|useState|useReducer|useRef|useContext|useSyncExternalStore|localStorage|sessionStorage)\b`,
        String.raw`\b(getBoundingClientRect|getClientRects|getBBox|getComputedStyle|(offset|client|scroll)(Width|Height|Top|Left)|\w+Observer)\b`,
        // The properties of CSS, in a stylesheet or in a style; the words themselves may be written in a comment.
        String.raw`\b(transition|animation)(-[a-z-]+)?\s*:|@keyframes`,
    ].join('|'),
);

test('no scene reads a clock, keeps state, waits, measures or animates by itself', () => {
    const files = readdirSync(join(ROOT, 'engine/scenes'), { recursive: true, encoding: 'utf8' }).filter((file) =>
        /\.(ts|tsx|css)$/.test(file),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
        const text = readFileSync(join(ROOT, 'engine/scenes', file), 'utf8');
        expect(text.match(FORBIDDEN)?.[0], file).toBeUndefined();
        // What draws keeps nothing between two frames in a variable of its file either.
        if (file.endsWith('.tsx')) expect(text.match(/^(export )?let\b.*/m)?.[0], file).toBeUndefined();
    }
});

test.each([
    'const width = element.offsetWidth;',
    'new ResizeObserver(measure)',
    'const theme = useContext(Theme);',
    "localStorage.getItem('answer')",
    '    transition: opacity 0.2s;',
    '    animation-name: rise;',
    '@keyframes rise {',
    'style={{ transition: "none" }}',
    'performance.now()',
])('a scene with "%s" in it would be refused', (line) => {
    expect(line).toMatch(FORBIDDEN);
});

test.each([
    '// The transition between two states is drawn by the time.',
    '/* No animation here: the picture is drawn anew for each time. */',
    'const transitions = scene.moves;',
    'const drawn = useMemo(() => arrange(ids), [ids]);',
])('a scene with "%s" in it is not', (line) => {
    expect(line).not.toMatch(FORBIDDEN);
});
