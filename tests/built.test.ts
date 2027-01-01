// The page as files: built once for everybody who asks, and never replaced by one that could not be built.
import { randomUUID } from 'node:crypto';
import { copyFileSync, cpSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { buildPage } from '../engine/server/http/build-page.ts';
import { ROOT, scratch } from './helpers.ts';

/** The code of the tool in a folder of its own, to be changed. */
function codeOfTheTool(): string {
    const root = scratch('tool');
    symlinkSync(join(ROOT, 'node_modules'), join(root, 'node_modules'));
    cpSync(join(ROOT, 'engine'), join(root, 'engine'), { recursive: true });
    copyFileSync(join(ROOT, 'package-lock.json'), join(root, 'package-lock.json'));
    return join(root, 'engine');
}

test('code that changes while it is built is built again; other packages make another page', async () => {
    const code = codeOfTheTool();
    // Never the same twice: a page that was built before, by this test too, is only read.
    const change = () => writeFileSync(join(code, 'web/main.tsx'), `\n// ${randomUUID()}\n`, { flag: 'a' });
    change();
    const asked = buildPage(code);
    change();
    const page = await asked;
    expect(await buildPage(code)).toEqual(page);
    writeFileSync(join(code, '../package-lock.json'), '\n', { flag: 'a' });
    expect((await buildPage(code)).version).not.toBe(page.version);
});

test('a page is built anew when the code is another; one that cannot be built says so and leaves the one before', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const code = codeOfTheTool();
    const main = join(code, 'web/main.tsx');
    const text = readFileSync(main, 'utf8');
    writeFileSync(main, `${text}\ndocument.title = 'the first';`);
    // Asked for by two at once, as by the server and an export.
    const [first, same] = await Promise.all([buildPage(code), buildPage(code)]);
    expect(same).toEqual(first);
    const scriptOf = ({ files }: typeof first) => [...files].find(([name]) => name.endsWith('.js'))?.[1].toString();
    expect(scriptOf(first)).toContain('the first');
    // The page of a viewer, whatever a test runs in: React without what it has for development.
    expect(scriptOf(first)).not.toContain('jsxDEV');

    writeFileSync(main, `${text}\nconst = ;`);
    await expect(buildPage(code)).rejects.toThrow('The page could not be built');
    expect(said.mock.calls.join()).toContain('main.tsx');
    await expect(buildPage(code)).rejects.toThrow('The page could not be built');

    writeFileSync(main, `${text}\ndocument.title = 'the first';`);
    expect(await buildPage(code)).toEqual(first);
    said.mockRestore();
});
