import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { type AddressInfo, createServer } from 'node:net';
import { join } from 'node:path';
import { expect, onTestFinished, test } from 'vitest';
import { addNote, readNotes } from '../engine/server/course/notes.ts';
import { addRequest } from '../engine/server/course/queue/add.ts';
import { readRequests } from '../engine/server/course/queue/request-files.ts';
import { claimNextRequest } from '../engine/server/course/queue/work.ts';
import { describeLength } from '../engine/server/lesson/length.ts';
import { takeStills } from '../engine/server/lesson/stills.ts';
import {
    agentOf,
    copyDemo,
    course,
    type Env,
    installed,
    lecture,
    ROOT,
    run,
    scratch,
    served,
    withServer,
} from './helpers.ts';

test('a build says how far the lesson is from the length in the plan, and which way; a damaged plan is no fault of it', () => {
    const { dir, env } = copyDemo();
    const id = '01-01-an-order';
    const planFile = join(dir, 'programme.json');
    const plan = JSON.parse(readFileSync(planFile, 'utf8'));
    plan.modules[0].lessons[0].minutes = 10;
    writeFileSync(planFile, JSON.stringify(plan));
    const lengthOf = (minutes: number) => describeLength(course(env), id, { segments: [], total: minutes * 60 } as any);
    expect([5, 9, 15].map(lengthOf)).toEqual([
        '0 segments, 5.0 min (the plan says 10: write more, or correct the plan)',
        '0 segments, 9.0 min',
        '0 segments, 15.0 min (the plan says 10: shorten it, or correct the plan)',
    ]);
    writeFileSync(planFile, '{');
    expect(lecture(env, 'build', id, '--silent')).toMatchObject({ status: 0, stderr: '' });
});

test('more words than a command takes are refused with what is wrong and the help of that command alone: a text without its quotes is not cut to its first word', () => {
    const { env } = copyDemo();
    const c = course(env);
    const { id } = addRequest(c, { kind: 'refresh-map' });
    claimNextRequest(c);
    for (const args of [
        ['queue', 'say', id, 'Reading', 'the', 'files'],
        ['queue', 'done', id, 'now'],
        ['queue', 'ask', id],
        ['queue', 'fail', id],
        ['queue', 'take', 'refresh-map', 'please'],
        ['queue', 'list'],
        ['notes', 'answer', 'a-note', 'Because', 'of', 'this'],
        ['notes', 'all'],
        ['document', 'course', 'a.json', 'b.json', '--version', 'x'],
        ['build', '01-01-an-order', '01-02-every-scene', '--ticket', 'one'],
        ['catalogue', 'code', '--index'],
        ['serve', '--port', 'http'],
        ['serve', '--port', '80.5'],
        ['serve', '--port', ''],
        ['build', '01-01-an-order', '--all', '--silent'],
        ['queue', 'done', id, '--reason', 'all is well'],
        ['queue', 'take', '--lesson', '01-01-an-order'],
        ['queue', 'take', '--forever'],
        ['review', '01-01-an-order', '--of', 'abc'],
    ]) {
        const { status, stderr } = lecture(env, ...args);
        expect(status, args.join(' ')).toBe(2);
        expect(stderr, args.join(' ')).toMatch(new RegExp(`^error: .+\n(.+\n)?\nUsage: lecture ${args[0]} `));
    }
    expect(lecture(env, 'films')).toMatchObject({
        status: 2,
        stderr: expect.stringContaining("unknown command 'films'"),
    });
    expect(readRequests(c)).toMatchObject([{ id, state: 'working' }]);
    expect(readRequests(c)[0].doing).toBeUndefined();
    expect(lecture(env, 'document', 'plan').stderr).toContain(
        'Allowed choices are course, profile, map, programme, progress.',
    );
});

test('a mistake is named before the help of its command, wherever --course stands', () => {
    const { env } = copyDemo();
    const afterDashes = 'A text that begins with - goes after a bare --, or through standard input.\n';
    for (const [words, mistake, help] of [
        [['queue', 'say', 'a.1', '-leading dash'], `unknown option '-leading dash'\n${afterDashes}`, 'queue say'],
        [['queue', '--jsn'], `unknown option '--jsn'\n(Did you mean --json?)\n${afterDashes}`, 'queue'],
        [['queue', 'fail', 'a.1', '--reason'], "option '--reason <text>' argument missing\n", 'queue fail'],
        [['serve', 'extra'], "too many arguments for 'serve'. Expected 0 arguments but got 1", 'serve'],
    ] as const)
        for (const line of [
            ['--course', 'demo', ...words],
            [...words, '--course', 'demo'],
        ]) {
            const { status, stdout, stderr } = lecture(env, ...line);
            expect([status, stdout], line.join(' ')).toEqual([2, '']);
            expect(stderr.startsWith(`error: ${mistake}`), stderr).toBe(true);
            expect(stderr.match(/^Usage: .*/gm), stderr).toEqual([expect.stringContaining(`Usage: lecture ${help} [`)]);
        }
});

test('an answer that is lost is told in words, and that the change may have been made', async () => {
    const { env } = copyDemo();
    for (const [answer, said] of [
        ['', 'the connection to the page of repo-lecture was lost'],
        [
            'HTTP/1.1 200 OK\r\ncontent-length: 50\r\n\r\n{"requ',
            'the answer of the page of repo-lecture cannot be read',
        ],
        ['HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nno', 'the answer of the page of repo-lecture cannot be read'],
    ]) {
        const server = createServer((socket) => void socket.once('data', () => socket.end(answer)));
        await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
        onTestFinished(() => void server.close());
        const { port } = server.address() as AddressInfo;
        const settings = { ...env, LECTURE_SERVER: `http://127.0.0.1:${port}` };
        expect(await run(settings, 'node', join(ROOT, 'engine/cli.ts'), 'queue', 'begin')).toEqual({
            status: 1,
            stdout: '',
            stderr: `${said}. What you asked for may have been done: look before you do it again\n`,
        });
    }
});

test('waiting that ended with nothing has a code of its own, by which the script on the host begins again', async () => {
    const { env } = copyDemo();
    let found = false;
    const server = createHttpServer((_request, response) => {
        response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ found }));
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    onTestFinished(() => void server.close());
    const settings = { ...env, LECTURE_SERVER: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
    const wait = (...args: string[]) => run(settings, 'node', join(ROOT, 'engine/cli.ts'), 'queue', 'wait', ...args);
    expect(await wait('--forever')).toEqual({ status: 75, stdout: '', stderr: '' });
    expect(await wait()).toMatchObject({ status: 0, stdout: 'nothing yet: run queue wait again\n' });
    found = true;
    expect((await wait('--forever')).status).toBe(0);
    expect(readFileSync(join(ROOT, 'lecture'), 'utf8')).toContain('75');
});

test('an answer of a reviewer that is empty is told as that, and one that is no JSON as that', () => {
    const { env } = copyDemo();
    const hand = (answer: string, input = '') =>
        spawnSync('node', [join(ROOT, 'engine/cli.ts'), 'review', '01-01-an-order', '--of', 'x', '--answer', answer], {
            env: { ...process.env, ...env } as NodeJS.ProcessEnv,
            input,
            encoding: 'utf8',
        });
    expect(hand('-')).toMatchObject({
        status: 1,
        stderr: 'the text is empty: - takes it from standard input\n',
    });
    expect(hand('{')).toMatchObject({ status: 1, stderr: expect.stringMatching(/^the answer is not JSON: /) });
});

test('a picture on which something is cut, and facts that could not be found, are told by how the command ends', () => {
    const { dir, env } = copyDemo();
    const id = '01-01-an-order';
    const file = join(dir, `lessons/${id}.json`);
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    lesson.segments[0].show = 'W'.repeat(400);
    writeFileSync(file, JSON.stringify(lesson));
    const browsers = { PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH };
    expect(lecture({ ...env, ...browsers }, 'stills', id)).toMatchObject({
        status: 1,
        stdout: expect.stringMatching(/^CUT segment 1 {2}caption: W+$/m),
    });
    mkdirSync(join(dir, 'rules'));
    writeFileSync(join(dir, 'rules/broken.yml'), 'id: [');
    expect(lecture(env, 'survey')).toMatchObject({
        status: 1,
        stdout: expect.stringMatching(/^facts\/tree\.json {2}\d+ files$[\s\S]*^facts\/outline\.txt {2}FAILED: /m),
    });
}, 60_000);

test('a command that needs the page says so in one line when the page does not run', () => {
    const { env } = copyDemo();
    const settings = { ...env, LECTURE_FOLDER: '/home/me/my tools' };
    for (const args of [
        ['queue'],
        ['queue', 'take'],
        ['notes'],
        ['document', 'map'],
        ['build', '01-01-an-order', '--ticket', 'a.1'],
    ])
        expect(lecture(settings, ...args), args.join(' ')).toMatchObject({
            status: 1,
            stdout: '',
            stderr: expect.stringMatching(
                /^(01-01-an-order: )?the page of repo-lecture does not answer, and this needs it: run '\/home\/me\/my tools\/start' first\n$/,
            ),
        });
});

test('git is given every word after `log` as it stands, also a -- and what looks like an option of the tool', () => {
    const { env } = copyDemo();
    // Both reach the one check of what git is asked, which names them.
    for (const word of ['-h', '--help']) {
        const { status, stderr } = lecture(env, 'git', 'log', '--course', 'demo', word, '--', 'src/gone.js');
        expect([status, stderr], word).toEqual([1, expect.stringContaining(word)]);
        expect(stderr).not.toContain('lecture git');
    }
    expect(lecture(env, 'git', 'show')).toMatchObject({
        status: 2,
        stderr: expect.stringContaining("unknown command 'show'"),
    });
});

test('a ticket that got lost on the way is said as that, not with the help of the command', () => {
    expect(lecture(copyDemo().env, 'queue', 'done', '')).toMatchObject({
        status: 1,
        stderr: 'a word after queue done is empty: a ticket is what queue take printed\n',
    });
});

test('the course is named with --course <id> or --course=<id>; a --course without a name is refused', async () => {
    const env = installed(['shop', 'blog']).env;
    const agent = await agentOf(env);
    expect((await agent('--course=blog', 'queue', 'add', 'refresh-map')).status).toBe(0);
    expect((await agent('queue', '--course=blog')).stdout).toMatch(/^waiting .* refresh-map\n$/);
    expect(await agent('queue', '--course', 'shop')).toMatchObject({ status: 0, stdout: '' });
    for (const args of [
        ['queue', '--course'],
        ['--course', '--json', 'queue'],
        ['queue', '--course='],
    ])
        expect(lecture(env, ...args).status, args.join(' ')).toBe(2);
});

test('a course whose lessons are a file and not a folder is said in words, by every command that lists them', () => {
    const { dir, env } = copyDemo();
    rmSync(join(dir, 'lessons'), { recursive: true });
    writeFileSync(join(dir, 'lessons'), '');
    for (const args of [['check'], ['build', '--all', '--silent']])
        expect(lecture(env, ...args), args.join(' ')).toMatchObject({
            status: 1,
            stdout: '',
            stderr: 'lessons in the course cannot be read: it should be a folder\n',
        });
});

test('the catalogue is for the course that is meant: without the kinds its viewer turned off, and whole only when there is no course', () => {
    const env = installed(['shop', 'blog']).env;
    writeFileSync(
        join(env.LECTURE_COURSES as string, 'shop/course.json'),
        JSON.stringify({ name: 'Shop', without: ['code'] }),
    );
    expect(lecture(env, 'catalogue', '--course', 'shop').stdout).not.toContain('### `code`');
    expect(lecture(env, 'catalogue', '--course', 'blog').stdout).toContain('### `code`');
    expect(lecture(env, 'catalogue')).toMatchObject({
        status: 1,
        stdout: '',
        stderr: 'there are several courses: name one of blog, shop with --course\n',
    });
    expect(lecture(env, 'catalogue', '--course', 'forum')).toMatchObject({
        status: 1,
        stderr: 'there is no course forum: there are blog, shop\n',
    });
    writeFileSync(
        join(env.LECTURE_COURSES as string, 'shop/course.json'),
        JSON.stringify({ name: 'Shop', without: 'code' }),
    );
    expect(lecture(env, 'catalogue', '--course', 'shop')).toMatchObject({
        status: 1,
        stderr: expect.stringMatching(/^course\.json: without: /),
    });
    expect(lecture(installed([]).env, 'catalogue')).toMatchObject({
        status: 0,
        stdout: expect.stringContaining('### `code`'),
    });
    // Whoever writes docs/scenes.md again asks for every kind, whatever a course turned off and whichever course is meant.
    expect(lecture(env, 'catalogue', '--all')).toMatchObject({
        status: 0,
        stdout: readFileSync(join(ROOT, 'docs/scenes.md'), 'utf8'),
    });
});

test('a course.json that cannot be read does not stop the commands: the course goes by the name of its folder and the check says what is wrong', () => {
    const { dir, env } = copyDemo();
    for (const broken of ['{ "name": ', '{}', '[]']) {
        writeFileSync(join(dir, 'course.json'), broken);
        expect(course(env).name, broken).toBe('demo');
        const checked = lecture(env, 'check');
        expect([checked.status, checked.stdout.split('\n')[1]], broken).toEqual([
            1,
            expect.stringMatching(/^ {2}ERROR course\.json(:| is not JSON:) /),
        ]);
    }
});

test('after a bare -- a word is what it is, though it reads like an option of the tool', async () => {
    const { env } = copyDemo();
    const agent = await agentOf(env);
    const c = course(env);
    addRequest(c, { kind: 'refresh-map' });
    const ticket = claimNextRequest(c)?.ticket ?? '';
    expect(await agent('queue', 'say', ticket, '--', '--course=none is what I read about')).toMatchObject({
        status: 0,
    });
    expect(readRequests(c)[0].doing).toBe('--course=none is what I read about');
});

test('a course without lessons has none to build; pictures of a lesson that are cut, a wrong rate and a survey say so by how they end', async () => {
    const { dir, env } = copyDemo();
    expect(lecture(env, 'export', '01-01-an-order', '--fps', '0').status).toBe(2);
    const surveyed = lecture(env, 'survey');
    expect([surveyed.status, surveyed.stdout]).toEqual([0, expect.stringMatching(/^facts\/tree\.json {2}\d+ files$/m)]);
    expect(JSON.parse(lecture(env, 'survey', '--json').stdout)).toContainEqual({
        file: 'tree.json',
        summary: '10 files',
    });
    const taken = lecture(
        { ...env, PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH },
        'stills',
        '01-01-an-order',
    );
    expect([taken.status, taken.stderr, taken.stdout]).toEqual([
        0,
        '',
        expect.stringContaining('/drafts/01-01-an-order/stills/sheet-1.png\n'),
    ]);
    rmSync(join(dir, 'lessons'), { recursive: true });
    expect(lecture(env, 'build', '--all', '--silent')).toMatchObject({
        status: 1,
        stderr: 'there are no lessons in this course yet\n',
    });
}, 60_000);

test('a draft whose film cannot be read is said at once, not waited for', async () => {
    const { dir, env } = copyDemo();
    mkdirSync(join(dir, 'drafts/01-01-an-order'), { recursive: true });
    writeFileSync(join(dir, 'drafts/01-01-an-order/film.json'), '{"segments": 1}');
    await expect(takeStills(course(env), '01-01-an-order')).rejects.toThrow(
        'the film of 01-01-an-order cannot be read: prepare it again',
    );
});

test('a port that is taken is said in one line, and the command ends', async () => {
    const { port } = await served({ bare: true });
    expect(lecture(copyDemo().env, 'serve', '--port', String(port))).toMatchObject({
        status: 1,
        stdout: '',
        stderr: `port ${port} is taken by another program: give another one with --port\n`,
    });
}, 30_000);

/** Runs lines of a shell as an agent does on the host, where `lecture` is the real script and Docker runs the command right here. */
async function onTheHost(env: Env, lines: string) {
    const bin = scratch('bin');
    writeFileSync(
        join(bin, 'docker'),
        `#!/bin/sh\n[ "$1 $2 $3 $4 $6 $7" = 'compose exec -T -e app lecture' ] && shift 7 && exec node '${ROOT}/engine/cli.ts' "$@"\n`,
    );
    chmodSync(join(bin, 'docker'), 0o755);
    const host = { PATH: `${bin}:${process.env.PATH}`, TOOL: join(ROOT, 'lecture') };
    return run({ ...(await withServer(env)), ...host }, 'sh', '-c', lines);
}

const HOSTILE = [
    'It is called by `echo RAN` and $(echo RAN), for $HOME.',
    '',
    `  "Both" quotes, it's 100% \\n \\\\ a backslash; & | > * ! — ż`,
    '--course=none',
].join('\n');

test('a text on standard input is kept as it was written, whatever a shell would make of it, by every command that takes one', async () => {
    const { env } = copyDemo();
    const c = course(env);
    const written = async (command: string) => {
        const { status, stderr } = await onTheHost(env, `"$TOOL" ${command} <<'TEXT'\n${HOSTILE}\nTEXT\n`);
        expect([status, stderr], command).toEqual([0, '']);
    };
    const { id: note } = addNote(c, { lesson: '01-01-an-order', time: 1, text: 'Who calls it?', kind: 'question' });
    await written(`notes answer ${note} -`);
    expect(readNotes(c).find(({ id }) => id === note)?.answer).toBe(HOSTILE);
    await written('queue add revise-programme --comment -');
    expect(readRequests(c)[0].comment).toBe(HOSTILE);
    const told = claimNextRequest(c)?.ticket ?? '';
    await written(`queue say ${told} -`);
    expect(readRequests(c)[0].doing).toBe(HOSTILE);
    await written(`queue fail ${told} --reason -`);
    expect(readRequests(c)[0]).toMatchObject({ state: 'failed', reason: HOSTILE });
    addRequest(c, { kind: 'refresh-map' });
    await written(`queue ask ${claimNextRequest(c)?.ticket} -`);
    expect(readRequests(c).find(({ state }) => state === 'asking')?.question).toBe(HOSTILE);
});

test('an empty standard input is said and nothing is written', async () => {
    const { env } = copyDemo();
    expect(await onTheHost(env, '"$TOOL" queue add revise-programme --comment - < /dev/null')).toMatchObject({
        status: 1,
        stderr: 'the text is empty: - takes it from standard input\n',
    });
    expect(readRequests(course(env))).toEqual([]);
});

test('doctor says the version, the free disk and which course has no repository', () => {
    const { root, env } = installed(['shop', 'blog']);
    rmSync(join(root, 'repos/blog'), { recursive: true });
    const { status, stdout } = lecture({ ...env, LECTURE_CODE: 'abc123', LECTURE_MODELS: root }, 'doctor');
    expect(status).toBe(1);
    expect(stdout).toContain('repo-lecture abc123\n');
    expect(stdout.match(/GB free/g)).toHaveLength(2);
    expect(stdout).toContain('course shop: its repository is there\n');
    expect(stdout).toContain('course blog: the repository of the course blog is not at');
});
