import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { buildPage } from '../engine/server/http/build-page.ts';
import { ROOT } from './installation.ts';

const read = (folder: string, ending: string) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith(ending))
        .map((file) => readFileSync(join(ROOT, folder, file), 'utf8'))
        .join('\n')
        .replace(/\/\*[\s\S]*?\*\/|@source .*|position: '\w+'/g, '');

const namesIn = (css: string) =>
    [...css.matchAll(/\.((?:[a-zA-Z_-]|\\.)(?:[\w-]|\\.)*)/g)].map(([, name]) => name.replaceAll('\\', ''));

/** Every word in a string of what draws a scene: a class may be put together from several. */
const wordsOf = (code: string) =>
    [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].flatMap(([text]) => text.match(/[\w-]+/g) ?? []);

test('no class of the page is one of a scene: the stage lies on the page, and would be drawn otherwise', async () => {
    const { files } = await buildPage();
    const built = [...files].filter(([name]) => name.endsWith('.css')).map(([, content]) => content.toString());
    const utilities = built.join('').match(/@layer utilities\{([\s\S]*)$/)?.[1] ?? '';
    const page = new Set([...namesIn(utilities.split('.stage')[0]), ...namesIn(read('engine/web', '.css'))]);
    expect(page).toContain('flex');
    expect(page).toContain('timeline-slider');
    page.delete('stage');
    const scenes = new Set([...namesIn(read('engine/scenes', '.css')), ...wordsOf(read('engine/scenes', '.tsx'))]);
    expect([...page].filter((name) => scenes.has(name))).toEqual([]);
});
