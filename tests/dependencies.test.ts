import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ROOT } from './helpers.ts';

test('every dependency has its reason in docs/dependencies.md, and that file names no other', () => {
    const { dependencies, devDependencies } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    const table = readFileSync(join(ROOT, 'docs/dependencies.md'), 'utf8');
    const named = [...table.matchAll(/^\| `([^`]+)` \| \S/gm)].map((row) => row[1]).sort();
    expect(named).toEqual(Object.keys({ ...dependencies, ...devDependencies }).sort());
});
