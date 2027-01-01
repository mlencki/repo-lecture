// What earlier versions of the tool left on the disk stays good, and what a newer one left is told as that.
import { cpSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, onTestFinished, test, vi } from 'vitest';
import { KINDS } from '../engine/scenes/schemas.ts';
import { loadCourse } from '../engine/server/course/course.ts';
import { documentRevision, readDocument, readDocuments, writeDocument } from '../engine/server/course/documents.ts';
import { openInstallation } from '../engine/server/course/installation.ts';
import { recordWatched } from '../engine/server/course/progress.ts';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { upgradeCourse } from '../engine/server/course/upgrade.ts';
import { readLesson } from '../engine/server/lesson/read-lessons.ts';
import { versionDir, watchableVersions } from '../engine/server/lesson/versions.ts';
import { previewSite } from '../engine/server/site/preview.ts';
import { DOCUMENTS } from '../engine/shared/course/documents.ts';
import { parseFilm } from '../engine/shared/lesson/film.ts';
import { FORMAT_STEPS, type StoredKind, toCurrentFormat } from '../engine/shared/stored.ts';
import { changes, filmsIn, jsonOf, lost, OLD } from './films.ts';
import { copyDemo, course, installed, publish, scratch } from './helpers.ts';

const ID = '01-01-an-order';
const FILMS = filmsIn(OLD);
const NEWER = 'made with a newer version of repo-lecture';

test.each(FILMS)('nothing in %s goes unread', (name) => {
    expect(lost(jsonOf(join(OLD, name)))).toEqual([]);
});

test('what is no longer read of a film is told by its place', () => {
    const film = jsonOf(join(OLD, 'demo-order/film.json'));
    film.segments[1] = { ...film.segments[1], tint: 1, scene: { ...film.segments[1].scene, tint: 1 } };
    expect(lost(film)).toEqual([
        'is not read any more: segments.1.tint',
        expect.stringMatching(/^segment 2 \(\w+\) is not a scene of today: .*tint/),
    ]);
});

test('a word that is gone and one that is new are both told, wherever they stand', () => {
    const said = (words: string) => [{ scene: 'code', words }];
    expect(changes(said('an order (cart)'), said('( cart ) an order'))).toEqual([]);
    expect(changes(said('one order, one cart'), said('one order, two'))).toEqual([
        'segment 1 (code) no longer shows: one cart; now shows: two',
    ]);
});

test('every kind of scene is in one of the old films', () => {
    const kinds = FILMS.flatMap((name) => jsonOf(join(OLD, name)).segments.map((segment: any) => segment.scene.type));
    expect(Object.keys(KINDS).filter((kind) => !kinds.includes(kind))).toEqual([]);
});

test.each(FILMS)('the lesson of %s can be read', (name) => {
    const dir = scratch();
    writeFileSync(join(dir, 'course.json'), '{ "name": "Old" }');
    const c = loadCourse('old', dir, dir);
    const file = join(OLD, dirname(name), 'lesson.json');
    const { id, title } = jsonOf(file);
    mkdirSync(c.lessonsDir);
    cpSync(file, c.lessonFile(id));
    expect(readLesson(c, id).title).toBe(title);
});

test('the documents of an old course can be read', () => {
    const { documents, errors } = readDocuments(loadCourse('raft', join(OLD, 'raft'), OLD));
    expect(errors).toEqual([]);
    expect(Object.values(documents)).not.toContain(null);
});

/** A step to a second format, for as long as the test runs. */
function step(kind: StoredKind, change: (typeof FORMAT_STEPS)[StoredKind][number]) {
    FORMAT_STEPS[kind].push(change);
    onTestFinished(() => void FORMAT_STEPS[kind].pop());
}

test('a file of an older format is brought up to date when it is read, and written with the number of the new one', () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const file = join(dir, 'course.json');
    writeFileSync(file, JSON.stringify({ called: 'Shop' }));
    step('course', ({ called, ...rest }) => ({ name: called, ...rest }));
    expect(readDocument(c, 'course')).toEqual({ name: 'Shop' });
    writeDocument(c, 'course', { name: 'The shop' });
    expect(jsonOf(file)).toEqual({ format: 2, name: 'The shop' });
    expect(readDocument(c, 'course')).toEqual({ name: 'The shop' });
});

test('a file goes through the steps from its own format on, and one already in the new shape stays as it is', () => {
    step('course', ({ called, ...rest }) => ({ title: called, ...rest }));
    step('course', ({ title, ...rest }) => ({ name: title, ...rest }));
    expect(toCurrentFormat('course', { called: 'Shop' })).toEqual({ name: 'Shop' });
    expect(toCurrentFormat('course', { format: 2, title: 'Shop', called: 'kept' })).toEqual({
        name: 'Shop',
        called: 'kept',
    });
    expect(toCurrentFormat('course', { format: 3, name: 'Shop', title: 'kept' })).toEqual({
        name: 'Shop',
        title: 'kept',
    });
});

test('a lesson an agent wrote in the new shape without a number is read as it is', () => {
    const c = course(copyDemo().env);
    step('lesson', ({ name, ...rest }) => ({ title: name, ...rest }));
    expect(readLesson(c, ID).title).toBe(jsonOf(c.lessonFile(ID)).title);
});

test('a film and a lesson are brought up to date too', async () => {
    const { env } = copyDemo();
    const c = course(env);
    const lesson = jsonOf(c.lessonFile(ID));
    const { title, ...old } = await publish(c, ID);
    writeFileSync(c.lessonFile(ID), JSON.stringify({ ...lesson, title: undefined, name: title }));
    for (const kind of ['film', 'lesson'] as const) step(kind, ({ name, ...rest }) => ({ title: name, ...rest }));
    expect(parseFilm({ ...old, name: title }).title).toBe(title);
    expect(readLesson(c, ID).title).toBe(title);
    // Made now, the film has the number and is read as it is.
    writeFileSync(c.lessonFile(ID), JSON.stringify({ ...lesson, format: 2 }));
    expect(await publish(c, ID)).toMatchObject({ format: 2, title });
});

/** The demo with its first lesson made, and its film then changed. */
async function filmed(change: (film: any) => unknown) {
    const { env } = copyDemo();
    const c = course(env);
    const { version } = await publish(c, ID);
    const file = join(versionDir(c, ID, version), 'film.json');
    const changed = change(jsonOf(file));
    writeFileSync(file, typeof changed === 'string' ? changed : JSON.stringify(changed));
    return c;
}
const scened = (scene: object) => (film: any) => ({
    ...film,
    segments: [...film.segments.slice(0, -1), { ...film.segments.at(-1), scene }],
});

test.each([
    ['of a newer format', 'newer', (film: any) => ({ ...film, format: 99 })],
    ['with a kind of scene that is not known', 'newer', scened({ type: 'no-such-kind' })],
    ['that is cut short', 'broken', (film: any) => JSON.stringify(film).slice(0, 500)],
    ['without its segments', 'broken', ({ segments: _, ...film }: any) => film],
    ['with a field that is not known', 'ready', (film: any) => ({ ...film, more: true })],
    [
        'with a field in a scene that is not known',
        'ready',
        scened({ ...(KINDS.quote.meta.example as object), more: true }),
    ],
])('a film %s is told as %s', async (_what, watch, change) => {
    const c = await filmed(change);
    const state = readCourseState(c);
    expect(state.lessons[0].watch).toBe(watch);
    // The course is made all the same: the page does not begin it anew.
    expect(state.step).toBeUndefined();
    // A site shows only what can be watched.
    expect(previewSite(c).lessons).toEqual(watch === 'ready' ? [ID] : []);
});

test.each(Object.keys(DOCUMENTS) as (keyof typeof DOCUMENTS)[])(
    'a newer %s is told as that, and nothing is written over it',
    (name) => {
        const { dir, env } = copyDemo();
        const c = course(env);
        const { file } = DOCUMENTS[name];
        const value = readDocument(c, name) ?? { watched: {} };
        writeFileSync(join(dir, file), JSON.stringify({ format: 99, unheard: 'of' }));
        const version = documentRevision(c, name);
        expect(readDocuments(c)).toMatchObject({ errors: [], madeByNewerTool: [`${file}: ${NEWER}`] });
        // The page has words of its own for it, and nothing for the agent to repair.
        expect(readCourseState(c)).toMatchObject({ problems: [], troubles: ['newer'] });
        expect(() => writeDocument(c, name, value as never)).toThrow(NEWER);
        if (name === 'progress') expect(() => recordWatched(c, ID, true)).toThrow(NEWER);
        expect(documentRevision(c, name)).toBe(version);
    },
);

test('what lies in build is brought up to date without the repository, and past a film that is damaged', async () => {
    const { root, env } = installed(['demo']);
    const c = course(env);
    const other = '01-02-every-scene';
    for (const id of [ID, other]) {
        await publish(c, id);
        mkdirSync(join(c.buildDir, id), { recursive: true });
        renameSync(join(versionDir(c, id, 1), 'film.json'), join(c.buildDir, id, 'film.json'));
        rmSync(join(c.dir, 'versions', id), { recursive: true });
    }
    writeFileSync(join(c.buildDir, ID, 'film.json'), '{');
    rmSync(join(root, 'repos/demo'), { recursive: true });
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => said.mockRestore());
    upgradeCourse(openInstallation(env), 'demo');
    expect(said.mock.calls.flat()).toEqual([expect.stringContaining(`the film of ${ID} in demo could not be`)]);
    expect([ID, other].map((id) => watchableVersions(c, id))).toEqual([[], [1]]);
});
