import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { buildLesson } from '../engine/server/lesson/build.ts';
import { narrationHash } from '../engine/server/lesson/narration.ts';
import { publishFilmWithoutVersion, restoreVersion, watchableVersions } from '../engine/server/lesson/versions.ts';
import { copyDemo, course, publish, served } from './helpers.ts';

const ID = '01-01-an-order';
/** The demo with its first lesson made, and a way to rewrite the lesson's title and make it again. */
async function made() {
    const demo = copyDemo();
    const c = course(demo.env);
    const file = join(demo.dir, 'lessons', `${ID}.json`);
    const first = await publish(c, ID);
    const retitled = async (title: string) => {
        writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), title }));
        return publish(c, ID);
    };
    return { ...demo, c, file, first, retitled };
}

test('a lesson made again from a changed text is a new version; made again from the same text it is the same one', async () => {
    const { c, first, retitled } = await made();
    expect(first.version).toBe(1);
    expect((await publish(c, ID)).version).toBe(1);
    expect((await retitled('How an order is made, told again')).version).toBe(2);
    expect(watchableVersions(c, ID)).toEqual([1, 2]);
    expect(readCourseState(c).lessons.find((lesson) => lesson.id === ID)).toMatchObject({ versions: [1, 2] });
    // The first version is kept whole: its text and its film.
    const kept = join(c.dir, 'versions', ID, '1');
    expect(JSON.parse(readFileSync(join(kept, 'lesson.json'), 'utf8')).title).toBe(first.title);
    expect(JSON.parse(readFileSync(join(kept, 'film.json'), 'utf8')).title).toBe(first.title);
});

test('an older version is taken back as a new one, so nothing made since is lost', async () => {
    const { c, file, first, retitled } = await made();
    await retitled('Told again');
    expect(restoreVersion(c, ID, 1)).toBe(3);
    expect(JSON.parse(readFileSync(file, 'utf8')).title).toBe(first.title);
    expect(watchableVersions(c, ID)).toEqual([1, 2, 3]);
    expect(() => restoreVersion(c, ID, 9)).toThrow(`${ID} has no version 9`);
    expect(existsSync(join(c.dir, 'versions', ID, '9'))).toBe(false);
});

test('the page is given the film of any version, and takes one back', async () => {
    const { env, first, retitled } = await made();
    await retitled('Told again');
    const { get, put } = await served({ bare: true }, env);
    const film = async (query = '') => JSON.parse((await get(`/api/lessons/${ID}/film${query}`)).body);
    expect(await film()).toMatchObject({ version: 2, title: 'Told again' });
    expect(await film('?version=1')).toMatchObject({ version: 1, title: first.title });
    expect((await get(`/api/lessons/${ID}/film?version=7`)).status).toBe(404);
    expect((await put('POST', `/api/lessons/${ID}/restore`, { version: 1 })).status).toBe(200);
    expect((await put('POST', `/api/lessons/${ID}/restore`, { version: 7 })).status).toBe(422);
    expect(await put('POST', '/api/lessons/..%2Flessons/restore', { version: 1 })).toMatchObject({ status: 404 });
    expect(await film()).toMatchObject({ version: 3, title: first.title });
});

/** The times a voice would have written for these segments, with a sound beside them: a narration without the model. */
function narrate(c: ReturnType<typeof course>, segments: { say: string; pause?: number }[]) {
    mkdirSync(join(c.draftsDir, ID), { recursive: true });
    const times = segments.map((segment, index) => ({
        start: index * 4,
        voice: index * 4 + 0.3,
        spoken: 3,
        end: index * 4 + 4,
        hash: narrationHash(segment),
    }));
    writeFileSync(
        join(c.draftsDir, ID, 'timeline.json'),
        JSON.stringify({ voice: 'am_michael', total: segments.length * 4, segments: times }),
    );
    writeFileSync(join(c.draftsDir, ID, 'narration.wav'), 'the sound of the first text');
}

test('going back to an earlier text is a new version when it says something else, though the film is the same', async () => {
    const { c, file } = await made();
    const first = readFileSync(file, 'utf8');
    // What a lesson says of a commit stands in its text and not in its film.
    const lesson = JSON.parse(first);
    lesson.segments[0].evidence = [{ level: 'read', file: 'src/orders/create.js', lines: [7, 11] }];
    const lines = (text: string) => writeFileSync(file, text);
    lines(JSON.stringify(lesson));
    const second = (await publish(c, ID)).version;
    lines(JSON.stringify(lesson, null, 2));
    expect((await publish(c, ID)).version).toBe((second ?? 0) + 1);
    lines(JSON.stringify(lesson));
    const last = (await publish(c, ID)).version;
    const kept = readFileSync(join(c.dir, 'versions', ID, String(last), 'lesson.json'), 'utf8');
    expect(kept).toBe(JSON.stringify(lesson));
});

test('a version is taken back only of a lesson, also when its folder is gone', async () => {
    const { c, dir } = await made();
    expect(() => restoreVersion(c, '../lessons', 1)).toThrow('../lessons is not the id of a lesson');
    rmSync(join(dir, 'lessons'), { recursive: true });
    expect(restoreVersion(c, ID, 1)).toBe(2);
    expect(existsSync(join(dir, 'lessons', `${ID}.json`))).toBe(true);
});

test('a version keeps its voice only when it was spoken, and a spoken one taken back is not spoken again', async () => {
    const demo = copyDemo();
    const c = course(demo.env);
    const lesson = JSON.parse(readFileSync(c.lessonFile(ID), 'utf8'));
    narrate(c, lesson.segments);
    expect((await publish(c, ID)).narrated).toBe(true);
    const kept = (version: number) => readdirSync(join(c.dir, 'versions', ID, String(version))).sort();
    expect(kept(1)).toEqual(['film.json', 'lesson.json', 'narration.wav', 'timeline.json']);
    // Another sentence: the voice in build is that of the first text, and is no part of what is made of the second.
    lesson.segments[3].say = 'The status four hundred twenty two says that the order cannot be made.';
    writeFileSync(c.lessonFile(ID), JSON.stringify(lesson));
    expect(await publish(c, ID)).toMatchObject({ version: 2, narrated: false });
    expect(kept(2)).toEqual(['film.json', 'lesson.json']);
    rmSync(c.draftsDir, { recursive: true });
    expect(restoreVersion(c, ID, 1)).toBe(3);
    expect(kept(3)).toEqual(kept(1));
    expect(readFileSync(join(c.dir, 'versions', ID, '3', 'narration.wav'), 'utf8')).toBe('the sound of the first text');
});

test('a version is taken back as it was, even when the target has moved on; the page then says that the code has changed', async () => {
    const { c, target, first, retitled } = await made();
    await retitled('Told again');
    writeFileSync(join(target, 'src/orders/create.js'), 'export {};\n');
    expect(restoreVersion(c, ID, 1)).toBe(3);
    expect(readCourseState(c).lessons[0]).toMatchObject({ title: first.title, watch: 'changed', versions: [1, 2, 3] });
});

test('a text the agent is writing, which no version keeps, is left alone when a version is taken back', async () => {
    const { c, file, first, retitled } = await made();
    await retitled('Told again');
    const text = JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), title: 'Not made yet' });
    writeFileSync(file, text);
    expect(restoreVersion(c, ID, 1)).toBe(3);
    expect(readFileSync(file, 'utf8')).toBe(text);
    expect(JSON.parse(readFileSync(join(c.dir, 'versions', ID, '3', 'film.json'), 'utf8')).title).toBe(first.title);
});

test('while a lesson is made again, or when that fails, the viewer has the one from before', async () => {
    const { c, dir, file, first } = await made();
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...lesson, title: 'Half written', segments: [] }));
    await expect(publish(c, ID)).rejects.toThrow();
    const watched = () =>
        JSON.parse(
            readFileSync(join(dir, 'versions', ID, String(watchableVersions(c, ID).at(-1)), 'film.json'), 'utf8'),
        );
    expect(watched()).toMatchObject({ version: 1, title: first.title });
    // Stopped by the viewer at the last moment: nothing is published either.
    writeFileSync(file, JSON.stringify({ ...lesson, title: 'Stopped' }));
    const stopped = () => {
        throw new Error('the viewer stopped it');
    };
    await expect(buildLesson(c, ID, { silent: true, keepAlive: stopped })).rejects.toThrow('the viewer stopped it');
    expect(watched().title).toBe(first.title);
    expect(readdirSync(join(dir, 'versions', ID))).toEqual(['1']);
});

test('a lesson an earlier version of the tool kept only in build is given a version, once', async () => {
    const { c, dir } = await made();
    renameSync(join(dir, 'versions', ID, '1'), join(dir, 'old'));
    mkdirSync(join(c.buildDir, ID), { recursive: true });
    renameSync(join(dir, 'old/film.json'), join(c.buildDir, ID, 'film.json'));
    publishFilmWithoutVersion(c, ID);
    publishFilmWithoutVersion(c, ID);
    expect(watchableVersions(c, ID)).toEqual([1]);
    expect(readCourseState(c).lessons[0]).toMatchObject({ watch: 'ready', versions: [1] });
});

test('a version whose making was cut short stops nothing: the next making takes the next number', async () => {
    const { c, retitled } = await made();
    mkdirSync(join(c.dir, 'versions', ID, '2'));
    expect((await publish(c, ID)).version).toBe(1);
    expect((await retitled('Told again')).version).toBe(3);
});

test('a lesson made before a rule of the scenes was added can still be watched', async () => {
    const { c, dir } = await made();
    const file = join(dir, 'versions', ID, '1/film.json');
    const film = JSON.parse(readFileSync(file, 'utf8'));
    film.segments[1].scene = { type: 'cells', cells: [{ value: 'two\nlines' }] };
    writeFileSync(file, JSON.stringify(film));
    expect(readCourseState(c).lessons[0].watch).toBe('ready');
});
