// The map of a large target: which part a file belongs to, how large the parts are, and a part with a map of its own.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkCourse } from '../engine/server/course/check.ts';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { moduleOf } from '../engine/shared/course/modules.ts';
import { copyDemo, course } from './helpers.ts';

const read = (dir: string) => JSON.parse(readFileSync(join(dir, 'map.json'), 'utf8'));
const CHAPTER = {
    summary: 'The orders, closer.',
    modules: [{ id: 'store', name: 'The store of orders', about: 'Keeps the orders.', paths: ['src/orders/store.js'] }],
    entries: [],
    flows: [
        {
            name: 'An order is kept',
            steps: [1, 2].map((line) => ({
                about: `Step ${line}.`,
                source: { file: 'src/orders/store.js', lines: [line, line] },
            })),
        },
    ],
    risks: [{ about: 'The number is lost on a restart.', source: { file: 'src/orders/store.js' } }],
    unknown: [],
    terms: [{ word: 'store', means: 'Where orders are kept.' }],
};

/** The demo with a map of its own for the orders. */
function studied(chapter: unknown = CHAPTER, name = 'orders') {
    const demo = copyDemo();
    mkdirSync(join(demo.dir, 'map'));
    writeFileSync(join(demo.dir, 'map', `${name}.json`), JSON.stringify(chapter));
    return demo;
}

test('a file belongs to the module with the longest path it lies under, and a name that only begins alike is not a folder', () => {
    const part = (id: string, ...paths: string[]) => ({ id, name: id, about: id, paths });
    const map = {
        modules: [part('all', 'src'), part('orders', 'src/orders/', 'main.js')],
        entries: [],
        flows: [],
        risks: [],
        unknown: [],
        terms: [],
    };
    const of = (file: string) => moduleOf(map, file)?.id;
    expect([
        of('src/orders/create.js'),
        of('src/orders-old/a.js'),
        of('main.js'),
        of('main.json'),
        of('docs/a.md'),
    ]).toEqual(['orders', 'all', 'orders', undefined, undefined]);
});

test('a module may be the whole target, or be written from the folder it is in; one with a longer path wins over the whole', () => {
    const part = (id: string, ...paths: string[]) => ({ id, name: id, about: id, paths });
    const map = {
        modules: [part('whole', '.'), part('orders', './src/orders/')],
        entries: [],
        flows: [],
        risks: [],
        unknown: [],
        terms: [],
    };
    expect(['src/orders/create.js', 'src/app.js', '.gitignore'].map((file) => moduleOf(map, file)?.id)).toEqual([
        'orders',
        'whole',
        'whole',
    ]);
});

test('a survey that cannot be read gives no sizes, and the page is there all the same', () => {
    const { dir, env } = studied();
    mkdirSync(join(dir, 'facts'), { recursive: true });
    for (const text of ['{"files": [', '{}', '{"files": [{"source": {}}]}']) {
        writeFileSync(join(dir, 'facts/tree.json'), text);
        expect(readCourseState(course(env)).sizes, text).toEqual({});
    }
});

test('the state says how many lines each module has once the target was surveyed, and carries the module maps', () => {
    const { dir, env } = studied();
    const c = course(env);
    expect(readCourseState(c).sizes).toEqual({});
    mkdirSync(join(dir, 'facts'), { recursive: true });
    const file = (name: string, language: string | null, lines: number) => ({
        source: { file: name },
        language,
        lines,
    });
    writeFileSync(
        join(dir, 'facts/tree.json'),
        JSON.stringify({
            files: [
                file('src/orders/create.js', 'JavaScript', 13),
                file('src/orders/store.js', 'JavaScript', 9),
                file('src/orders/x.lock', null, 900),
            ],
        }),
    );
    expect(readCourseState(c).sizes).toEqual({ orders: 22 });
    expect(readCourseState(c).moduleMaps.orders.summary).toBe('The orders, closer.');
});

test('a chapter is held to the target as the map is, and belongs to a module of the map', () => {
    expect(checkCourse(course(studied().env)).errors).toEqual([]);
    const wrong = { ...CHAPTER, risks: [{ about: 'Gone.', source: { file: 'src/gone.js' } }] };
    expect(checkCourse(course(studied(wrong).env)).errors).toEqual([
        'map/orders.json: risks.0: src/gone.js is not in the target',
    ]);
    expect(checkCourse(course(studied(CHAPTER, 'nothing').env)).errors).toEqual([
        'map/nothing.json: map.json has no module nothing',
    ]);
    const { modules: _, ...without } = CHAPTER;
    expect(checkCourse(course(studied(without).env)).errors[0]).toMatch(/^map\/orders\.json: modules/);
});

test('a module may name a folder of code that is called secret; a file of that name is still refused', () => {
    const demo = copyDemo();
    mkdirSync(join(demo.target, 'src/secret'));
    writeFileSync(join(demo.target, 'src/secret/seal.js'), '//\n');
    writeFileSync(join(demo.target, 'src/secrets'), 'x\n');
    const map = read(demo.dir);
    map.modules[0].paths = ['src/secret', 'src/secrets'];
    writeFileSync(join(demo.dir, 'map.json'), JSON.stringify(map));
    expect(checkCourse(course(demo.env)).errors).toEqual([
        'map.json: modules.0.paths.1: src/secrets is a secrets file and is never shown',
    ]);
});
