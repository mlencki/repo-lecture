import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { writeAgentDocument } from '../engine/server/course/agent.ts';
import { checkCourse } from '../engine/server/course/check.ts';
import { documentRevision, readDocument, writeDocument } from '../engine/server/course/documents.ts';
import { addRequest } from '../engine/server/course/queue/add.ts';
import { readRequests } from '../engine/server/course/queue/request-files.ts';
import { askViewer, claimNextRequest, closeRequest, reportProgress } from '../engine/server/course/queue/work.ts';
import { agentOf, copyDemo, course, WRITABLE } from './helpers.ts';

const demo = () => {
    const copy = copyDemo();
    return { ...copy, c: course(copy.env) };
};
const change = (dir: string, file: string, how: (document: any) => void) => {
    const document = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    how(document);
    writeFileSync(join(dir, file), JSON.stringify(document));
};

test('the documents of the demo course are right, against their schemas, the target and each other', () => {
    expect(checkCourse(demo().c)).toEqual({ errors: [], warnings: [WRITABLE] });
});

test('a course with no documents yet has nothing wrong with it', () => {
    const { c, dir } = demo();
    for (const file of ['profile.json', 'map.json', 'programme.json']) rmSync(join(dir, file));
    expect(readDocument(c, 'map')).toBeNull();
    expect(documentRevision(c, 'map')).toBe('');
    expect(checkCourse(c)).toEqual({ errors: [], warnings: [WRITABLE] });
});

test('a document is written whole and its version changes with its text', () => {
    const { c, dir } = demo();
    const before = documentRevision(c, 'profile');
    const profile = readDocument(c, 'profile');
    writeDocument(c, 'profile', { ...profile, about: 'I know HTTP.' });
    expect(documentRevision(c, 'profile')).not.toBe(before);
    expect(readDocument(c, 'profile')?.about).toBe('I know HTTP.');
    expect(readdirSync(dir).filter((name) => name.endsWith('.tmp'))).toEqual([]);
    expect(() => writeDocument(c, 'profile', { about: ['everything'] } as any)).toThrow(/^profile\.json: about: /);
    expect(readDocument(c, 'profile')?.about).toBe('I know HTTP.');
});

test('a document is read and written as its schema makes it: with what it leaves out filled in and its texts trimmed', () => {
    const { c, dir } = demo();
    change(dir, 'map.json', (map) => delete map.terms);
    expect(readDocument(c, 'map')?.terms).toEqual([]);
    writeDocument(c, 'profile', { about: '  I know HTTP.\n' });
    expect(JSON.parse(readFileSync(join(dir, 'profile.json'), 'utf8'))).toEqual({ about: 'I know HTTP.' });
});

test.each([
    [
        'a map that points outside the target',
        'map.json',
        (map: any) => (map.entries[0].source.file = '../course.json'),
        'map.json: entries.0: ../course.json is outside the target',
    ],
    [
        'a step of a flow in a file that is not there',
        'map.json',
        (map: any) => (map.flows[0].steps[1].source.file = 'src/none.js'),
        'map.json: flows.0.steps.1: src/none.js is not in the target',
    ],
    [
        'a risk read from a secrets file',
        'map.json',
        (map: any) => (map.risks[0].source.file = '.env'),
        'map.json: risks.0: .env is a secrets file and is never shown',
    ],
    [
        'a source whose lines are past the end of its file',
        'map.json',
        (map: any) => (map.entries[0].source.lines = [900, 950]),
        'map.json: entries.0: lines 900 to 950 are not inside package.json, which has 11',
    ],
    [
        'a source whose last line is before its first',
        'map.json',
        (map: any) => (map.risks[0].source = { file: 'package.json', lines: [6, 3] }),
        'map.json: risks.0: lines 6 to 3 are not inside package.json, which has 11',
    ],
    [
        'a module of the map in a folder that is not there',
        'map.json',
        (map: any) => map.modules[0].paths.push('src/none'),
        'map.json: modules.0.paths.1: src/none is not in the target',
    ],
    [
        'a module of the map outside the target',
        'map.json',
        (map: any) => (map.modules[1].paths[0] = '..'),
        'map.json: modules.1.paths.0: .. is outside the target',
    ],
    [
        'a module of the map that is a secrets file',
        'map.json',
        (map: any) => (map.modules[0].paths[0] = '.env'),
        'map.json: modules.0.paths.0: .env is a secrets file and is never shown',
    ],
    [
        'a lesson planned twice',
        'programme.json',
        (programme: any) => programme.modules[1].lessons.push(programme.modules[0].lessons[0]),
        'programme.json: the lesson 01-01-an-order is planned twice',
    ],
    [
        'a depth that does not exist',
        'programme.json',
        (programme: any) => (programme.modules[0].depth = 'bottomless'),
        expect.stringMatching(/^programme\.json: modules\.0\.depth: /),
    ],
    [
        'a module that is there twice',
        'programme.json',
        (programme: any) => programme.modules.push({ ...programme.modules[0], lessons: [] }),
        'programme.json: the module orders is there twice',
    ],
    [
        'a token written into the map',
        'map.json',
        (map: any) => (map.risks[0].about = `The deploy script sends ghp_${'a1B2'.repeat(9)} in the clear.`),
        'map.json: a text in it looks like a secret (a GitHub token)',
    ],
    [
        'a token written into the programme',
        'programme.json',
        (programme: any) => (programme.modules[0].lessons[0].title = `The key AKIA${'A1B2'.repeat(4)}`),
        'programme.json: a text in it looks like a secret (an AWS access key)',
    ],
    [
        'a token the viewer wrote about themselves',
        'profile.json',
        (profile: any) => (profile.about = `My key is AKIA${'A1B2'.repeat(4)}`),
        'profile.json: a text in it looks like a secret (an AWS access key)',
    ],
    ['a document that is not JSON', 'profile.json', null, expect.stringMatching(/^profile\.json is not JSON: /)],
])('an error: %s', (_name, file, how, message) => {
    const { c, dir } = demo();
    if (how) change(dir, file, how);
    else writeFileSync(join(dir, file), '{ knows');
    expect(checkCourse(c).errors).toEqual([message]);
});

test('a module of the map may be the whole target', () => {
    const { c, dir } = demo();
    change(dir, 'map.json', (map) => (map.modules[0].paths = ['.', 'src/']));
    expect(checkCourse(c)).toEqual({ errors: [], warnings: [WRITABLE] });
});

test('what a lesson needs is taught before it, but for what the viewer skips: that they know', () => {
    const { c, dir } = demo();
    const teach = (depth: string) =>
        change(dir, 'programme.json', ({ modules: [first, last] }) => {
            first.lessons[0].needs = ['the application'];
            last.lessons[0].teaches = ['the application'];
            last.lessons[0].needs = ['a cart'];
            first.lessons[1].teaches = ['a cart'];
            last.depth = depth;
        });
    const { warnings: before } = checkCourse(c);
    teach('normal');
    expect(checkCourse(c).warnings).toContain(
        'programme.json: 01-01-an-order needs "the application", which only 02-01-the-application teaches, after it',
    );
    teach('skip');
    expect(checkCourse(c).warnings).toEqual(before);
});

test('a document of the agent, or what the viewer said to it, holds no token', async () => {
    const { c, dir, env } = demo();
    const token = `ghp_${'a1B2'.repeat(9)}`;
    for (const name of ['map', 'programme', 'course', 'profile'] as const) {
        const file = join(dir, `${name}.json`);
        const before = readFileSync(file, 'utf8');
        const value = name === 'profile' ? { about: token } : { ...JSON.parse(before), [token]: 1 };
        expect(() => writeAgentDocument(c, name, documentRevision(c, name), value), name).toThrow(
            `${name}.json looks like a secret (a GitHub token) and was not kept`,
        );
        expect(readFileSync(file, 'utf8')).toBe(before);
    }
    const agent = await agentOf(env);
    expect(await agent('queue', 'add', 'refresh-map', '--comment', token)).toMatchObject({
        status: 1,
        stderr: 'the comment looks like a secret (a GitHub token) and was not kept\n',
    });
    expect(readRequests(c)).toEqual([]);
});

test('a lesson in no module of the programme is a warning', () => {
    const { c, dir } = demo();
    change(dir, 'programme.json', (programme) => programme.modules[0].lessons.splice(1, 1));
    expect(checkCourse(c)).toEqual({
        errors: [],
        warnings: ['the lesson 01-02-every-scene is in no module of the plan', WRITABLE],
    });
});

test('what the agent says of a request is kept in the course and read by the viewer: no token goes there', () => {
    const { c } = demo();
    addRequest(c, { kind: 'refresh-map' });
    const { ticket } = claimNextRequest(c) ?? expect.unreachable();
    const token = `ghp_${'a1B2'.repeat(9)}`;
    expect(() => reportProgress(c, ticket, `Reading with ${token}`)).toThrow(
        'what was said looks like a secret (a GitHub token) and was not kept',
    );
    expect(() => closeRequest(c, ticket, 'failed', `It needs ${token}`)).toThrow(
        'the reason looks like a secret (a GitHub token) and was not kept',
    );
    expect(() => askViewer(c, ticket, `Is ${token} live?`)).toThrow(
        'looks like a secret (a GitHub token) and was not kept',
    );
    reportProgress(c, ticket, 'Reading the routes');
    expect(readRequests(c)[0].doing).toBe('Reading the routes');
});

test('a request must be of a kind the queue knows; a file in the queue that is not a request is an error of the course', () => {
    const { c, dir } = demo();
    // One line that says where, not the list a schema gives.
    expect(() => addRequest(c, { kind: 'make-coffee' } as any)).toThrow(/^kind: /);
    mkdirSync(join(dir, 'queue/waiting'), { recursive: true });
    writeFileSync(join(dir, 'queue/waiting/zz-broken.json'), '{ "kind": ');
    expect(claimNextRequest(c)).toBeNull();
    expect(readRequests(c)).toEqual([]);
    expect(checkCourse(c).errors).toEqual(['queue/waiting/zz-broken.json is not a request']);
});

test('a request is known by the name of its file, whatever id is written in it', () => {
    const { c, dir } = demo();
    mkdirSync(join(dir, 'queue/waiting'), { recursive: true });
    writeFileSync(
        join(dir, 'queue/waiting/aa-1.json'),
        JSON.stringify({ kind: 'profile-changed', id: 'other', created: '2026-01-01T00:00:00.000Z' }),
    );
    const taken = claimNextRequest(c) ?? expect.unreachable();
    expect(taken).toMatchObject({ id: 'aa-1', ticket: 'aa-1.1' });
    closeRequest(c, taken.ticket, 'done');
    expect(readdirSync(join(dir, 'queue/done'))).toEqual(['aa-1.json']);
});

test('a file among the notes that is not a note is an error of the course; a folder of the course that is a file is one too', () => {
    const { c, dir } = demo();
    mkdirSync(join(dir, 'notes'));
    writeFileSync(join(dir, 'notes/zz-broken.json'), '{ "text": ');
    expect(checkCourse(c).errors).toEqual(['notes/zz-broken.json is not a note']);
    rmSync(join(dir, 'notes'), { recursive: true });
    for (const folder of ['notes', 'queue']) writeFileSync(join(dir, folder), '');
    expect(checkCourse(c).errors).toEqual([
        'queue in the course cannot be read: it should be a folder',
        'notes in the course cannot be read: it should be a folder',
    ]);
});

test('a file among the lessons whose name is not the id of a lesson is an error of the course, since no listing shows it', () => {
    const { c, dir } = demo();
    writeFileSync(join(dir, 'lessons/Payments.json'), '{}');
    writeFileSync(join(dir, 'lessons/notes.txt'), '');
    expect(checkCourse(c).errors).toEqual(['lessons/Payments.json is not a lesson: its name is not the id of one']);
});

test('progress.json is kept by the page: the command reads it and does not write it', async () => {
    const { env, dir } = demo();
    const agent = await agentOf(env);
    writeFileSync(join(dir, 'new.json'), JSON.stringify({ watched: {} }));
    expect((await agent('document', 'progress')).status).toBe(0);
    expect(await agent('document', 'progress', join(dir, 'new.json'), '--version', '')).toMatchObject({
        status: 1,
        stderr: 'progress.json is kept by the page and is not written from here\n',
    });
    expect(existsSync(join(dir, 'progress.json'))).toBe(false);
});

test('the list of the queue names a file that is not a request apart from the requests, and makes no request of it', async () => {
    const { dir, env } = demo();
    const agent = await agentOf(env);
    mkdirSync(join(dir, 'queue/waiting'), { recursive: true });
    writeFileSync(join(dir, 'queue/waiting/zz-broken.json'), '{ "kind": ');
    const said = { status: 0, stderr: 'queue/waiting/zz-broken.json is not a request\n' };
    expect(await agent('queue')).toMatchObject({ ...said, stdout: '' });
    expect(await agent('queue', '--json')).toMatchObject({ ...said, stdout: '[]\n' });
});

test('the agent writes a document on top of the version it read: a change of the viewer in between is not lost', async () => {
    const demo = copyDemo();
    const c = course(demo.env);
    const agent = await agentOf(demo.env);
    const read = JSON.parse((await agent('document', 'programme')).stdout);
    expect(read.version).toBe(documentRevision(c, 'programme'));
    expect(read.value.budget).toBe(20);
    const mine = join(demo.dir, 'mine.json');
    writeFileSync(mine, JSON.stringify({ ...read.value, budget: 45 }));
    // The viewer changes the programme on the page while the agent thinks.
    const file = join(demo.dir, 'programme.json');
    writeFileSync(file, JSON.stringify({ ...read.value, budget: 30 }));
    const refused = await agent('document', 'programme', mine, '--version', read.version);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toMatch(/programme\.json was changed in the meantime: read it again/);
    expect(JSON.parse(readFileSync(file, 'utf8')).budget).toBe(30);
    const written = await agent('document', 'programme', mine, '--version', documentRevision(c, 'programme'));
    expect(written.status, written.stderr).toBe(0);
    expect(JSON.parse(readFileSync(file, 'utf8')).budget).toBe(45);
    expect(JSON.parse(written.stdout).version).toBe(documentRevision(c, 'programme'));
    // What does not hold is refused with the place, and nothing is written.
    writeFileSync(mine, JSON.stringify({ ...read.value, budget: 'much' }));
    const wrong = await agent('document', 'programme', mine, '--version', documentRevision(c, 'programme'));
    expect([wrong.status, wrong.stderr.trim()]).toEqual([1, expect.stringMatching(/^programme\.json: budget/)]);
    expect((await agent('document', 'programme', mine)).status).toBe(2);
});

test('lessons planned for more minutes than the viewer has are a warning', () => {
    const demo = copyDemo();
    const file = join(demo.dir, 'programme.json');
    const budget = (programme: object) => {
        writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), ...programme }));
        return checkCourse(course(demo.env)).warnings.filter((warning) => warning !== WRITABLE);
    };
    expect(budget({ budget: 6 })).toEqual(['programme.json: the lessons take 17 minutes and the budget is 6']);
    // No budget at all is no limit, and a module that is left out takes no time.
    expect(budget({ budget: 0 })).toEqual([]);
    const { modules } = JSON.parse(readFileSync(file, 'utf8'));
    expect(budget({ budget: 6, modules: [{ ...modules[0], depth: 'skip' }, modules[1]] })).toEqual([]);
    expect(budget({ budget: 6, modules: [modules[0], { ...modules[1], depth: 'skip' }] })).toEqual([
        'programme.json: the lessons take 14 minutes and the budget is 6',
    ]);
});
