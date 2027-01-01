import { chmodSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, onTestFinished, test } from 'vitest';
import { checkCourse } from '../engine/server/course/check.ts';
import { chooseCourse, openInstallation, singleCourse } from '../engine/server/course/installation.ts';
import { agentOf, copyDemo, course, type Env, installed, lecture, publish, served, WRITABLE } from './helpers.ts';

/** Installs the demo under each of the names, and gives every course a name of its own. */
function named(...names: string[]): { root: string; env: Env } {
    const made = installed(names);
    for (const name of names)
        writeFileSync(join(made.root, 'courses', name, 'course.json'), JSON.stringify({ name: `The ${name}` }));
    return made;
}

test('the courses of an installation are its folders with a course.json; each has its repository under its own name', () => {
    const { root, env } = named('shop', 'blog');
    mkdirSync(join(root, 'courses/not-a-course'));
    const all = openInstallation(env);
    expect(all.ids()).toEqual(['blog', 'shop']);
    expect(all.open('shop')).toMatchObject({
        id: 'shop',
        name: 'The shop',
        dir: join(root, 'courses/shop'),
        target: join(root, 'repos/shop'),
    });
});

test('a course of an installation whose repository can be written says so: the mount is meant to be read only', () => {
    const { root, env } = named('shop');
    expect(checkCourse(openInstallation(env).open('shop')).warnings).toContain(WRITABLE);
    chmodSync(join(root, 'repos/shop'), 0o555);
    onTestFinished(() => chmodSync(join(root, 'repos/shop'), 0o755));
    expect(checkCourse(openInstallation(env).open('shop')).warnings).not.toContain(WRITABLE);
});

test('one course need not be named; of several one must be, and the names are given', () => {
    expect(chooseCourse(openInstallation(named('shop').env)).id).toBe('shop');
    const two = openInstallation(named('shop', 'blog').env);
    expect(chooseCourse(two, 'blog').id).toBe('blog');
    expect(() => chooseCourse(two)).toThrow('there are several courses: name one of blog, shop');
    expect(() => chooseCourse(two, 'forum')).toThrow('there is no course forum: there are blog, shop');
    expect(() => chooseCourse(two, '../shop')).toThrow('there is no course ../shop');
    expect(() => chooseCourse(openInstallation(named().env))).toThrow('there is no course yet');
});

test('a course whose repository is not there says how to bring it', () => {
    const { root, env } = named('shop');
    rmSync(join(root, 'repos/shop'), { recursive: true });
    expect(() => chooseCourse(openInstallation(env))).toThrow(
        /^the repository of the course shop is not at .*repos\/shop: mount it there in compose\.override\.yaml/,
    );
});

test('a command says which course it is for with --course, anywhere among its arguments', async () => {
    const { env } = named('shop', 'blog');
    const agent = await agentOf(env);
    expect(lecture(env, 'check')).toMatchObject({
        status: 1,
        stderr: 'there are several courses: name one of blog, shop with --course\n',
    });
    expect(lecture(env, 'check', '--course', 'blog').stdout).toMatch(/^course\n/);
    expect((await agent('--course', 'shop', 'queue', 'add', 'refresh-map')).status).toBe(0);
    expect((await agent('queue', '--course', 'shop')).stdout).toMatch(/^waiting .* refresh-map\b.*\n$/);
    expect((await agent('queue', '--course', 'blog')).stdout).toBe('');
});

test('the page lists the courses, and every question to it says which course it is about', async () => {
    const { root, env } = named('shop', 'blog');
    rmSync(join(root, 'repos/blog'), { recursive: true });
    const { get, put } = await served({ bare: true }, env);
    expect(JSON.parse((await get('/api/courses')).body)).toEqual([
        {
            id: 'blog',
            name: 'The blog',
            error: expect.stringMatching(/^the repository of the course blog is not at /),
            trouble: 'moved',
        },
        { id: 'shop', name: 'The shop', state: JSON.parse((await get('/api/state?course=shop')).body) },
    ]);
    expect(JSON.parse((await get('/api/state?course=shop')).body)).toMatchObject({ id: 'shop', name: 'The shop' });
    expect(await get('/api/state')).toMatchObject({
        status: 422,
        body: '{"error":"there are several courses: name one of blog, shop"}',
    });
    expect((await get('/api/state?course=forum')).status).toBe(404);
    expect((await put('POST', '/api/queue?course=shop', { kind: 'refresh-map' })).status).toBe(200);
    expect(JSON.parse((await get('/api/state?course=shop')).body).queue).toHaveLength(1);
});

test('a course whose programme is broken is still listed as one to open: the course itself says what is wrong', async () => {
    const { root, env } = named('shop', 'blog');
    writeFileSync(join(root, 'courses/blog/programme.json'), '{ "budget"');
    const { get } = await served({ bare: true }, env);
    const [blog, shop] = JSON.parse((await get('/api/courses')).body);
    expect(blog).toMatchObject({ id: 'blog', name: 'The blog', state: { documents: { programme: null } } });
    expect(shop.state.lessons).toHaveLength(4);
    expect(blog.state.problems).toEqual([expect.stringMatching(/^programme\.json is not JSON: /)]);
});

test('a lesson that was made is watched without the repository, and the page says that it is missing', async () => {
    const { root, env } = named('shop');
    const id = '01-01-an-order';
    await publish(course(env), id);
    rmSync(join(root, 'repos/shop'), { recursive: true });
    const { get } = await served({ bare: true }, env);
    const state = await get('/api/state');
    expect(state.status).toBe(200);
    const { lessons, problems, troubles } = JSON.parse(state.body);
    // Code that is not there did not change.
    expect(lessons[0]).toMatchObject({ id, watch: 'ready', changed: [] });
    expect({ problems, troubles }).toEqual({ problems: [], troubles: ['moved'] });
    expect((await get(`/api/lessons/${id}/film`)).status).toBe(200);
    expect(JSON.parse((await get('/api/courses')).body)[0].state.lessons[0].watch).toBe('ready');
    // What reads the code still needs it.
    expect(lecture(env, 'build', id, '--silent')).toMatchObject({
        status: 1,
        stderr: expect.stringMatching(/^the repository of the course shop is not at /),
    });
});

test('a course is deleted whole and alone: its repository and the other courses stay, and only a course that is listed can go', async () => {
    const { root, env } = named('shop', 'blog');
    writeFileSync(join(root, 'courses/precious.txt'), 'kept');
    const { put, get } = await served({ bare: true }, env);
    for (const wrong of ['forum', '..', '%2e%2e%2frepos', 'precious.txt'])
        expect((await put('DELETE', `/api/courses/${wrong}`, {})).status).not.toBe(200);
    expect((await put('DELETE', '/api/courses/shop', {}, { origin: 'http://elsewhere.example' })).status).toBe(403);
    expect(openInstallation(env).ids()).toEqual(['blog', 'shop']);
    // One whose repository is gone can be deleted too.
    rmSync(join(root, 'repos/blog'), { recursive: true });
    expect((await put('DELETE', '/api/courses/blog', {})).status).toBe(200);
    expect(readdirSync(join(root, 'courses')).sort()).toEqual(['precious.txt', 'shop']);
    expect((await put('DELETE', '/api/courses/shop', {})).status).toBe(200);
    expect(readdirSync(join(root, 'repos/shop'))).not.toHaveLength(0);
    expect((await get('/api/courses')).body).toBe('[]');
});

test('a course that is shown alone, for a picture or a video of it, cannot be deleted from there', () => {
    const { dir, env } = copyDemo();
    expect(() => singleCourse(chooseCourse(openInstallation(env))).remove('demo')).toThrow(
        'not where it is shown alone',
    );
    expect(existsSync(join(dir, 'course.json'))).toBe(true);
});
