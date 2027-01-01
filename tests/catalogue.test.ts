import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { catalogue, catalogueIndex, catalogueOf, illustratedCatalogue } from '../engine/scenes/catalogue.ts';
import { GROUPS } from '../engine/scenes/meta.ts';
import { KINDS } from '../engine/scenes/schemas.ts';
import { ROOT } from './helpers.ts';

test.each(Object.entries(KINDS))(
    'the scene %s says what it is for, and its example is a scene of its kind',
    (kind, { schema, meta }) => {
        expect(GROUPS).toContain(meta.group);
        expect(meta.question).toMatch(/\?$/);
        expect(meta.use.length).toBeGreaterThan(20);
        expect(meta.avoid.length).toBeGreaterThan(20);
        expect(schema.parse(meta.example).type).toBe(kind);
    },
);

test('the catalogue lists every scene under its group, with its question and fields; one kind alone comes with its example', () => {
    const text = catalogue();
    for (const [kind, { meta }] of Object.entries(KINDS)) {
        const part = text.split(`### \`${kind}\``)[1]?.split('\n### ')[0] ?? '';
        expect(part, kind).toContain(meta.question);
        expect(part, kind).toContain(meta.use);
        expect(catalogueOf([kind]), kind).toContain(`"type": "${kind}"`);
        expect(text.indexOf(`## ${meta.group}`), kind).toBeLessThan(text.indexOf(`### \`${kind}\``));
    }
    const code = text.split('### `code`')[1];
    expect(code).toContain('- `file`: text. A path inside the target.');
    expect(code).toContain('- `lines`: 2 whole numbers. The first and the last highlighted line, counted from 1.');
    expect(code).toContain('- `path` (optional):');
    expect(code).toContain('    - `steps`: a list of 2 to 6, each:');
    expect(code).toContain('        - `label`: text, up to 26.');
    // No line ends a sentence and then opens a list.
    expect(text).not.toMatch(/\.:$/m);
});

test('the catalogue says every limit a schema holds a field to: the most of a number, what an id is, what a list of lists holds', () => {
    const text = catalogue();
    expect(text).toContain('- `exit` (optional): a whole number from 0 to 255.');
    expect(text).toContain('    - `status`: a whole number from 100 to 599.');
    expect(text).toContain(
        '- `rows`: a list of 1 to 7, each a list, each text, up to 40. Each row has a cell for every column.',
    );
    expect(text).toContain('    - `id`: an id.');
    expect(text).toContain('An id is up to 20 lowercase letters, digits and hyphens.');
    expect(text).toContain('    - `body` (optional): text. At most 10 lines of at most 54 characters.');
    expect(text).toContain(
        '- `lines`: 2 whole numbers. The first and the last line that are there now, counted from 1: at most 8.',
    );
    expect(text).toContain('    - `path`: text. A file or folder in the target; no name over 28 characters.');
    expect(text).toContain('        - `from`: a number from 0.');
    expect(text).toContain('        - `x`: a number from 5 to 95.'.slice(4));
    expect(text).toContain('        - `waits` (optional): `true`. Drawn empty.');
    // A whole number without a limit of its own is not given the limits of the machine.
    expect(text).not.toMatch(/9007199254740991/);
});

test('the index names every kind with its question and is a tenth of the catalogue; several kinds are shown at once', () => {
    const index = catalogueIndex();
    for (const [kind, { meta }] of Object.entries(KINDS)) expect(index).toContain(`\n${kind}: ${meta.question}\n`);
    expect(index.length).toBeLessThan(catalogue().length / 10);
    expect(catalogueIndex(['quiz'])).not.toContain('\nquiz: ');
    const two = catalogueOf(['flow', 'cells']);
    for (const kind of ['flow', 'cells']) expect(two).toContain(`"type": "${kind}"`);
});

test('docs/scenes.md is the catalogue as the code gives it now, with a picture of every kind', () => {
    const page = readFileSync(join(ROOT, 'docs/scenes.md'), 'utf8');
    expect(page).toBe(illustratedCatalogue());
    expect(page).toContain('<a href="#align-which-part-here-corresponds-to-which-part-there">');
    const pictures = readdirSync(join(ROOT, 'docs/pictures/scenes'));
    expect(pictures.sort()).toEqual(
        Object.keys(KINDS)
            .map((kind) => `${kind}.webp`)
            .sort(),
    );
    for (const picture of pictures) expect(page.split(`pictures/scenes/${picture}`)).toHaveLength(3);
});

test('the catalogue is short to read whole, and one kind of scene is shown in full when asked for', () => {
    expect(catalogue()).not.toContain('```json');
    // Under 820 characters a kind: each new kind of scene makes the catalogue longer, and none may be wordy.
    expect(catalogue().length).toBeLessThan(Object.keys(KINDS).length * 820);
    const one = catalogueOf(['code']);
    expect(one).toContain('### `code`');
    expect(one).toContain('```json');
    expect(one).not.toContain('### `annotate`');
    expect(() => catalogueOf(['nothing'])).toThrow('there is no scene nothing: there are ');
    // One kind alone says what an id is when it has one, as the whole catalogue does once.
    expect(catalogueOf(['flow'])).toContain('    - `id`: an id.');
    expect(catalogueOf(['flow'])).toMatch(/\n\nAn id is up to 20 lowercase letters, digits and hyphens\.\n$/);
    expect(one).not.toContain('An id is');
});
