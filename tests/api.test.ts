import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { expect, onTestFinished, test, vi } from 'vitest';
import { answerNote, readNotes } from '../engine/server/course/notes.ts';
import { readRequests } from '../engine/server/course/queue/request-files.ts';
import { askViewer, claimNextRequest } from '../engine/server/course/queue/work.ts';
import { agentOf, copyDemo, course, publish, served } from './helpers.ts';

async function demo() {
    const copy = copyDemo();
    const c = course(copy.env);
    const page = await served({ bare: true }, copy.env);
    const state = async () => JSON.parse((await page.get('/api/state')).body);
    return { ...copy, ...page, c, state };
}

test('the state of the course: its documents with their versions, and how far each lesson is', async () => {
    const { c, state, target } = await demo();
    await publish(c, '01-01-an-order');
    const all = await state();
    expect(all).toMatchObject({ name: 'demo', target: 'demo', problems: [], queue: [], notes: [], update: false });
    expect(all.documents.profile.about).toMatch(/^I know JavaScript/);
    expect(Object.keys(all.revisions).sort()).toEqual(['course', 'map', 'profile', 'programme', 'progress']);
    expect(all.revisions.progress).toBe('');
    expect(all.lessons.map((lesson: any) => [lesson.id, lesson.module, lesson.watch, lesson.versions])).toEqual([
        ['01-01-an-order', 'orders', 'ready', [1]],
        ['01-02-every-scene', 'orders', 'nothing', []],
        ['01-03-payments', 'orders', 'nothing', []],
        ['02-01-the-application', 'shop', 'nothing', []],
    ]);
    // The target moves on under a film: the lesson is about what was, and says where.
    const file = join(target, 'src/orders/create.js');
    writeFileSync(file, readFileSync(file, 'utf8').replace('422', '400'));
    expect((await state()).lessons[0]).toMatchObject({
        watch: 'changed',
        changed: ['src/orders/create.js 7-9', 'src/orders/create.js 7-11'],
    });
});

test('a new course, with nothing but its name, has a state and no problems', async () => {
    const { dir, state } = await demo();
    for (const name of ['profile.json', 'map.json', 'programme.json', 'lessons'])
        rmSync(join(dir, name), { recursive: true });
    expect(await state()).toMatchObject({
        documents: { profile: null, map: null, programme: null },
        lessons: [],
        problems: [],
    });
});

test('a document that is wrong on the disk is a problem the page can show, not a page that fails', async () => {
    const { dir, state } = await demo();
    writeFileSync(join(dir, 'programme.json'), '{ "budget": ');
    const all = await state();
    expect(all.documents.programme).toBeNull();
    expect(all.problems).toEqual([expect.stringMatching(/^programme\.json is not JSON/)]);
    expect(all.lessons.map((lesson: any) => lesson.module)).toEqual(['', '']);
});

test('a folder of the course that is a file is a problem the page shows, each said once, not a page that fails', async () => {
    const { dir, state } = await demo();
    rmSync(join(dir, 'lessons'), { recursive: true });
    mkdirSync(join(dir, 'versions'));
    for (const folder of ['lessons', 'queue', 'notes', 'versions/programme']) writeFileSync(join(dir, folder), '');
    const all = await state();
    expect(all.problems.sort()).toEqual(
        ['lessons', 'notes', 'queue', 'versions/programme'].map(
            (folder) => `${folder} in the course cannot be read: it should be a folder`,
        ),
    );
    expect(all).toMatchObject({ queue: [], notes: [], plans: [] });
    expect(all.lessons.map((lesson: any) => lesson.watch)).toEqual(Array(4).fill('nothing'));
});

test('the viewer skips a module and includes it again as deep as it was; what waits of it is not made', async () => {
    const { c, put, state } = await demo();
    const skip = (module: string, skipped: boolean) => put('PUT', '/api/programme/skipped', { module, skipped });
    const before = (await state()).documents.programme;
    await put('POST', '/api/queue', { kind: 'write-lesson', lesson: '02-01-the-application' });
    expect((await skip('shop', true)).status).toBe(200);
    await skip('shop', true);
    expect((await state()).documents.programme.modules[1]).toMatchObject({ depth: 'skip', was: 'overview' });
    expect(readRequests(c)).toEqual([]);
    await skip('shop', false);
    expect((await state()).documents.programme).toEqual(before);
    expect(await skip('cellar', true)).toMatchObject({
        status: 422,
        body: { error: 'there is no module cellar in the plan' },
    });
});

test('the viewer turns kinds of scene off and on; the other settings of the course stay', async () => {
    const { put, state } = await demo();
    const before = (await state()).documents.course;
    const turn = (kinds: string[], on: boolean) => put('PUT', '/api/scenes', { kinds, on });
    await turn(['quiz', 'chart'], false);
    await turn(['quiz', 'table'], false);
    expect((await state()).documents.course).toEqual({ ...before, without: ['quiz', 'chart', 'table'] });
    await turn(['quiz', 'table'], true);
    expect((await state()).documents.course.without).toEqual(['chart']);
    expect((await turn(['no-such-kind'], false)).status).toBe(422);
});

test('a profile written on top of a version that is gone is refused, and nothing is written', async () => {
    const { c, put, state } = await demo();
    const { documents, revisions: versions } = await state();
    const late = await put('PUT', '/api/profile', { version: 'an-older-one', about: 'I know HTTP.' });
    expect(late).toEqual({
        status: 409,
        body: { error: 'profile.json was changed in the meantime: read it again and make the change again' },
    });
    expect((await state()).documents.profile).toEqual(documents.profile);
    expect(readRequests(c)).toEqual([]);
    const long = await put('PUT', '/api/profile', { version: versions.profile, about: 'x'.repeat(4001) });
    expect(long).toMatchObject({ status: 422, body: { error: expect.stringMatching(/^profile\.json: about: /) } });
    expect((await put('PUT', '/api/profile', '{ "version": ')).status).toBe(422);
});

test('a changed profile asks the agent to look again; a profile saved as it was does not', async () => {
    const { c, put, state } = await demo();
    const { documents, revisions: versions } = await state();
    expect((await put('PUT', '/api/profile', { version: versions.profile, ...documents.profile })).status).toBe(200);
    expect(readRequests(c)).toEqual([]);
    // Space around the text is not kept, so it is no change either.
    const spaced = {
        version: (await state()).revisions.profile,
        about: `  ${documents.profile.about}\n`,
    };
    expect((await put('PUT', '/api/profile', spaced)).status).toBe(200);
    expect(readRequests(c)).toEqual([]);
    const now = (await state()).revisions.profile;
    expect((await put('PUT', '/api/profile', { version: now, about: 'I know HTTP.' })).status).toBe(200);
    expect(readRequests(c).map((request) => [request.kind, request.state])).toEqual([['profile-changed', 'waiting']]);
});

test('a request of the viewer waits in the queue; one of an unknown kind is refused', async () => {
    const { put, state } = await demo();
    const asked = await put('POST', '/api/queue', {
        kind: 'write-lesson',
        lesson: '01-03-payments',
        comment: 'Show the failure too.',
    });
    expect(asked.status).toBe(200);
    expect((await state()).queue).toEqual([{ ...asked.body, state: 'waiting' }]);
    expect((await put('POST', '/api/queue', { kind: 'make-coffee' })).status).toBe(422);
});

test('a note remembers the moment it was written at; a question also asks the agent, whose answer the page then has', async () => {
    const { c, put, state } = await demo();
    await publish(c, '01-01-an-order');
    const note = await put('POST', '/api/notes', {
        lesson: '01-01-an-order',
        time: 15,
        text: 'Why 422 and not 400?',
        kind: 'question',
    });
    expect(note.status).toBe(200);
    expect(note.body).toMatchObject({
        scene: 'code src/orders/create.js',
        said: expect.stringContaining('checks that the cart has items'),
    });
    await put('POST', '/api/notes', { lesson: '01-02-every-scene', time: 0, text: 'Watch again.', kind: 'note' });
    expect(readRequests(c).map(({ kind, note, lesson }) => ({ kind, note, lesson }))).toEqual([
        { kind: 'answer-note', note: note.body.id, lesson: '01-01-an-order' },
    ]);
    answerNote(c, note.body.id, 'Because the request was understood; only its content cannot be carried out.');
    const all = await state();
    expect(all.notes.map((each: any) => [each.text, each.said !== '', each.answer?.slice(0, 7)])).toEqual([
        ['Why 422 and not 400?', true, 'Because'],
        ['Watch again.', false, undefined],
    ]);
    expect(() => answerNote(c, '../course', 'x')).toThrow('there is no note ../course');
    expect(() => answerNote(c, note.body.id, `Send ghp_${'a1B2'.repeat(9)} with it.`)).toThrow(
        'the answer looks like a secret (a GitHub token) and was not kept',
    );
    expect((await put('POST', '/api/notes', { lesson: '../x', time: 0, text: 'x', kind: 'note' })).status).toBe(422);
});

test('a note written over a film that cannot be read is kept all the same, without its moment', async () => {
    const { c, dir, put } = await demo();
    await publish(c, '01-01-an-order');
    for (const film of ['{ "segments": ', JSON.stringify({ segments: [] })]) {
        writeFileSync(join(dir, 'versions/01-01-an-order/1/film.json'), film);
        const note = await put('POST', '/api/notes', {
            lesson: '01-01-an-order',
            time: 15,
            text: 'Keep this.',
            kind: 'note',
        });
        expect(note).toMatchObject({ status: 200, body: { text: 'Keep this.', said: '', scene: '' } });
    }
    expect(readNotes(c)).toHaveLength(2);
});

test('a profile that is broken on the disk can be saved over from the page', async () => {
    const { c, dir, put, state } = await demo();
    const good = (await state()).documents.profile;
    writeFileSync(join(dir, 'profile.json'), '{ "about": ');
    const { revisions: versions, documents } = await state();
    expect(documents.profile).toBeNull();
    expect((await put('PUT', '/api/profile', { version: versions.profile, ...good })).status).toBe(200);
    expect((await state()).documents.profile).toEqual(good);
    // What the profile said before could not be read, so the agent is asked to look again.
    expect(readRequests(c).map((request) => request.kind)).toEqual(['profile-changed']);
});

test('a body larger than a megabyte is refused', async () => {
    const { put, state } = await demo();
    const sent = await put('POST', '/api/queue', { kind: 'refresh-map', comment: 'x'.repeat(1024 * 1024) });
    expect(sent).toEqual({ status: 422, body: { error: 'the body is too large: 1 MB at most' } });
    expect((await state()).queue).toEqual([]);
});

test('a client that is still sending when its body is refused as too large gets the answer, and the server goes on', async () => {
    const { port, state } = await demo();
    const answer = await new Promise<{ status: number; body: string }>((done, failed) => {
        const call = request(
            {
                host: '127.0.0.1',
                port,
                path: '/api/queue',
                method: 'POST',
                headers: {
                    host: `localhost:${port}`,
                    origin: `http://localhost:${port}`,
                    'content-type': 'application/json',
                },
            },
            (response) => {
                let body = '';
                response.on('data', (chunk) => (body += chunk));
                response.on('end', () => done({ status: response.statusCode ?? 0, body }));
            },
        );
        // A piece every few milliseconds, sixteen megabytes in all: long after the limit was passed it is still sending.
        // The server reads the rest and keeps none of it.
        const piece = Buffer.alloc(64 * 1024, 'x');
        let sent = 0;
        const more = setInterval(() => {
            if (sent++ < 256 && !call.destroyed) call.write(piece, () => {});
            else clearInterval(more);
        }, 2);
        call.on('error', (error) => {
            clearInterval(more);
            failed(error);
        });
    });
    expect(answer).toEqual({ status: 422, body: '{"error":"the body is too large: 1 MB at most"}' });
    expect((await state()).queue).toEqual([]);
});

test('what was watched is kept also when the file before is damaged: that is set aside', async () => {
    const { put, state, dir } = await demo();
    writeFileSync(join(dir, 'progress.json'), '{ "watched": ');
    expect((await put('PUT', '/api/progress', { lesson: '01-01-an-order', watched: true })).status).toBe(200);
    expect((await state()).lessons[0].watched).toMatch(/^20\d\d-/);
    expect(readFileSync(join(dir, 'progress.json.broken'), 'utf8')).toBe('{ "watched": ');
});

test('a client that goes away while the rest of a too large body is read harms nothing', async () => {
    const { port, state } = await demo();
    const lost: unknown[] = [];
    const keep = (reason: unknown) => void lost.push(reason);
    process.on('unhandledRejection', keep);
    onTestFinished(() => void process.off('unhandledRejection', keep));
    const call = request({
        host: '127.0.0.1',
        port,
        path: '/api/queue',
        method: 'POST',
        headers: {
            host: `localhost:${port}`,
            origin: `http://localhost:${port}`,
            'content-type': 'application/json',
            'content-length': 8 * 1024 * 1024,
        },
    });
    call.on('error', () => {});
    const answered = new Promise((done) => call.once('response', done));
    call.write(Buffer.alloc(3 * 1024 * 1024, 'x'));
    await answered;
    call.write(Buffer.alloc(64 * 1024, 'x'));
    call.destroy();
    await new Promise((done) => setTimeout(done, 200));
    expect(lost).toEqual([]);
    expect((await state()).queue).toEqual([]);
});

test('a question that cannot be asked is not left as a note, and one can be asked while the plan is damaged', async () => {
    const { put, dir, c } = await demo();
    const ask = (lesson: string) => put('POST', '/api/notes', { lesson, time: 1, text: 'Why?', kind: 'question' });
    expect((await ask('09-09-nope')).status).toBe(422);
    expect(readNotes(c)).toEqual([]);
    writeFileSync(join(dir, 'programme.json'), '{');
    expect((await ask('01-01-an-order')).status).toBe(200);
    expect(readRequests(c)).toMatchObject([{ kind: 'answer-note', note: readNotes(c)[0].id }]);
});

test('a lesson is marked as watched, and unmarked', async () => {
    const { put, state, dir } = await demo();
    expect((await put('PUT', '/api/progress', { lesson: '../x', watched: true })).status).toBe(422);
    expect(existsSync(join(dir, 'progress.json'))).toBe(false);
    expect((await put('PUT', '/api/progress', { lesson: '01-01-an-order', watched: true })).status).toBe(200);
    expect((await state()).lessons[0].watched).toMatch(/^20\d\d-/);
    await put('PUT', '/api/progress', { lesson: '01-01-an-order', watched: false });
    expect((await state()).lessons[0].watched).toBeUndefined();
    expect(existsSync(join(dir, 'progress.json'))).toBe(true);
});

test('a reply to an exercise is kept as right or wrong, or as a rating of how clear the lesson was, never as both', async () => {
    const { c, put, dir } = await demo();
    const [lesson, other] = ['01-01-an-order', '01-02-every-scene'];
    for (const id of [lesson, other]) await publish(c, id);
    const reply = (value: object) => put('PUT', '/api/replies', { version: 1, ...value });
    const kept = () => JSON.parse(readFileSync(join(dir, 'progress.json'), 'utf8'));
    expect((await put('PUT', '/api/progress', { lesson: other, watched: true })).status).toBe(200);
    expect((await reply({ lesson, segment: 3, rating: 'partly' })).status).toBe(200);
    expect((await reply({ lesson, segment: 2, right: true })).status).toBe(200);
    expect((await reply({ lesson, segment: 3, rating: 'unclear' })).status).toBe(200);
    // Another segment of the lesson, and another lesson: what was kept before stays.
    expect((await reply({ lesson, segment: 5, right: false })).status).toBe(200);
    expect((await reply({ lesson: other, segment: 2, right: false })).status).toBe(200);
    expect((await reply({ lesson: other, segment: 9, rating: 'clear' })).status).toBe(200);
    const all = {
        watched: { [other]: expect.stringMatching(/^20/) },
        ratings: { [lesson]: { 3: 'unclear' }, [other]: { 9: 'clear' } },
        replies: { [lesson]: { 2: true, 5: false }, [other]: { 2: false } },
    };
    expect(kept()).toEqual(all);
    for (const wrong of [
        { rating: 'fine' },
        { right: true, rating: 'clear' },
        {},
        { right: true, lesson: '../x' },
        { right: true, segment: 0 },
        { right: true, segment: 1000 },
        { right: true, segment: 1.5 },
        { right: true, version: 0 },
    ])
        expect((await reply({ lesson, segment: 1, ...wrong })).status, JSON.stringify(wrong)).toBe(422);
    // A lesson the course does not have has no version to answer to: nothing is kept.
    expect((await reply({ lesson: '09-09-not-written', segment: 1, right: true })).status).toBe(200);
    expect(kept()).toEqual(all);
    // Marking the lesson as watched afterwards keeps what was answered in it.
    expect((await put('PUT', '/api/progress', { lesson, watched: true })).status).toBe(200);
    expect(kept()).toEqual({ ...all, watched: { ...all.watched, [lesson]: expect.stringMatching(/^20/) } });
});

test('an answer belongs to the version of the lesson it was given in: one to an older version is not kept, and a new version starts without any', async () => {
    const { c, put, dir } = await demo();
    const [lesson, other] = ['01-01-an-order', '01-02-every-scene'];
    const kept = () => JSON.parse(readFileSync(join(dir, 'progress.json'), 'utf8'));
    for (const id of [lesson, other]) await publish(c, id);
    await put('PUT', '/api/replies', { lesson, segment: 2, right: true, version: 1 });
    await put('PUT', '/api/replies', { lesson, segment: 3, rating: 'unclear', version: 1 });
    await put('PUT', '/api/replies', { lesson: other, segment: 2, right: false, version: 1 });
    await put('PUT', '/api/progress', { lesson, watched: true });
    // Made again from the same text it is the same version, and keeps its answers.
    await publish(c, lesson);
    expect(kept().replies).toEqual({ [lesson]: { 2: true }, [other]: { 2: false } });
    // Written again, it may ask other things in those places: what was answered there says nothing about it.
    const file = join(dir, 'lessons', `${lesson}.json`);
    writeFileSync(file, readFileSync(file, 'utf8').replace('How an order is made', 'How an order is made now'));
    await publish(c, lesson);
    expect(kept()).toEqual({
        watched: { [lesson]: expect.stringMatching(/^20/) },
        replies: { [other]: { 2: false } },
        ratings: {},
    });
    // A viewer who is still on the first version answers there: the page is told nothing went wrong, and nothing is kept.
    expect((await put('PUT', '/api/replies', { lesson, segment: 2, right: true, version: 1 })).status).toBe(200);
    expect(kept().replies).toEqual({ [other]: { 2: false } });
    expect((await put('PUT', '/api/replies', { lesson, segment: 2, right: false, version: 2 })).status).toBe(200);
    expect(kept().replies).toEqual({ [lesson]: { 2: false }, [other]: { 2: false } });
});

test('the page of another site can change nothing: not with its origin, and not with a form', async () => {
    const { c, put, port } = await demo();
    const asked = { kind: 'refresh-map' };
    expect((await put('POST', '/api/queue', asked, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await put('POST', '/api/queue', asked, { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await put('POST', '/api/queue', asked, { host: 'evil.example' })).status).toBe(403);
    // A form needs no permission to be sent, but it cannot say that it carries JSON.
    expect(await put('POST', '/api/queue', JSON.stringify(asked), { 'content-type': 'text/plain' })).toEqual({
        status: 422,
        body: { error: 'the body must be application/json' },
    });
    expect((await put('POST', '/api/queue', asked, { origin: `http://localhost:${port}` })).status).toBe(200);
    expect(readRequests(c)).toHaveLength(1);
});

test('an open page is told when the course changes', async () => {
    const { c, port, put } = await demo();
    const heard: string[] = [];
    const call = request(
        { host: '127.0.0.1', port, path: '/api/events', headers: { host: `localhost:${port}` } },
        (response) => {
            expect(response.headers['content-type']).toBe('text/event-stream');
            response.on('data', (chunk) =>
                heard.push(
                    ...String(chunk)
                        .split('\n')
                        .filter((line) => line.startsWith('event: ')),
                ),
            );
        },
    );
    call.end();
    await expect.poll(() => heard).toEqual(['event: hello']);
    await put('POST', '/api/queue', { kind: 'refresh-map' });
    await expect.poll(() => heard, { timeout: 5000 }).toEqual(['event: hello', 'event: changed']);
    expect(readRequests(c)).toHaveLength(1);
    call.destroy();
});

test('only what reads the stream of events is given one', async () => {
    const { port } = await demo();
    const answer = await fetch(`http://127.0.0.1:${port}/api/events`, { method: 'HEAD' });
    expect(answer.status).toBe(404);
});

test('a look at the course that fails does not end the server: the open page is told of the next change', async () => {
    const { dir, port, put } = await demo();
    mkdirSync(join(dir, 'notes'));
    const heard: string[] = [];
    const call = request(
        { host: '127.0.0.1', port, path: '/api/events', headers: { host: `localhost:${port}` } },
        (response) => {
            response.on('data', (chunk) => heard.push(...String(chunk).split('\n').filter(Boolean)));
        },
    );
    call.end();
    await expect.poll(() => heard).toContain('event: hello');
    // A folder that cannot be listed: the look that is made every second fails for as long as it is so.
    chmodSync(join(dir, 'notes'), 0);
    await new Promise((done) => setTimeout(done, 1500));
    chmodSync(join(dir, 'notes'), 0o755);
    expect(heard).not.toContain('event: changed');
    await put('POST', '/api/queue', { kind: 'refresh-map' });
    await expect.poll(() => heard, { timeout: 5000 }).toContain('event: changed');
    call.destroy();
});

test('the viewer takes back what they asked for, asks for all the rest, and answers the agent', async () => {
    const { c, put, state } = await demo();
    await publish(c, '01-01-an-order');
    const { body } = await put('POST', '/api/queue', { kind: 'write-lesson', lesson: '01-03-payments' });
    expect((await put('DELETE', `/api/queue/${body.id}`, {})).status).toBe(200);
    expect((await state()).queue).toEqual([]);
    expect((await put('POST', '/api/queue/rest', {})).status).toBe(200);
    expect((await state()).queue.map((request: any) => request.lesson)).toEqual([
        '01-02-every-scene',
        '01-03-payments',
        '02-01-the-application',
    ]);
    const { ticket, id } = claimNextRequest(c) ?? expect.unreachable();
    askViewer(c, ticket, 'Which one is live?');
    expect((await put('DELETE', '/api/queue/rest', {})).status).toBe(200);
    expect((await state()).agent).toMatchObject({ is: 'asks', waiting: 0 });
    expect((await put('POST', `/api/queue/${id}/answer`, { text: ' ' })).status).toBe(422);
    expect((await put('POST', `/api/queue/${id}/answer`, { text: 'The second' })).status).toBe(200);
    expect(claimNextRequest(c)).toMatchObject({ id, answer: 'The second' });
    expect((await put('POST', '/api/queue', { kind: 'write-lesson', lesson: '09-09-not-there' })).status).toBe(422);
});

test('a note is removed, and with it the question that still waits', async () => {
    const { put, state } = await demo();
    const { body } = await put('POST', '/api/notes', {
        lesson: '01-01-an-order',
        time: 1,
        text: 'Why?',
        kind: 'question',
    });
    expect((await state()).queue).toHaveLength(1);
    expect((await put('DELETE', `/api/notes/${body.id}`, {})).status).toBe(200);
    expect(await state()).toMatchObject({ notes: [], queue: [] });
});

test('what is refused is told apart from what goes wrong: a fault of the tool is not an answer to the viewer, and stands in the log', async () => {
    const { dir, env } = copyDemo();
    const { put, get } = await served({ bare: true }, env);
    expect(await put('POST', '/api/programme/restore', { version: 7 })).toEqual({
        status: 422,
        body: { error: 'there is no version 7 of the plan' },
    });
    expect((await put('DELETE', '/api/courses/%', {})).status).toBe(400);
    // A file lies where the folder of the notes belongs.
    rmSync(join(dir, 'notes'), { recursive: true, force: true });
    writeFileSync(join(dir, 'notes'), '');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => log.mockRestore());
    const note = { lesson: '01-01-an-order', version: 1, time: 0, text: 'x', kind: 'note' };
    expect((await put('POST', '/api/notes', note)).status).toBe(500);
    expect(log).toHaveBeenCalledOnce();
    expect((await get('/api/state')).status).toBe(200);
});

test('an agent that waits is said to be there until it goes, and is told as soon as there is something', async () => {
    const { c, dir, env, put, state } = await demo();
    const agent = await agentOf(env);
    const waiting = agent('queue', 'wait');
    await expect.poll(async () => (await state()).agent.is, { timeout: 5000 }).toBe('ready');
    await put('POST', '/api/queue', { kind: 'profile-changed' });
    expect((await waiting).stdout).toBe('something is waiting: take it with queue take\n');
    claimNextRequest(c);
    const { port } = await served({ bare: true }, env);
    const call = request({
        host: '127.0.0.1',
        port,
        path: '/api/agent/queue/wait',
        method: 'POST',
        headers: { host: `localhost:${port}`, 'sec-fetch-site': 'none' },
    });
    call.on('error', () => {});
    call.end();
    const lastSign = () => statSync(join(dir, 'queue/heard')).mtimeMs;
    const before = lastSign();
    await expect.poll(lastSign, { timeout: 5000 }).toBeGreaterThan(before);
    call.destroy();
    await new Promise((done) => setTimeout(done, 1100));
    const atTheEnd = lastSign();
    await new Promise((done) => setTimeout(done, 1500));
    expect(lastSign()).toBe(atTheEnd);
});

test('kinds of scene are not switched over settings that are damaged, and the page says so in plain words', async () => {
    const { dir, put } = await demo();
    const file = join(dir, 'course.json');
    writeFileSync(file, '{ "name": ');
    expect(await put('PUT', '/api/scenes', { kinds: ['quiz'], on: false })).toMatchObject({
        status: 422,
        body: {
            error: 'The settings of this course are damaged, so this cannot be changed. Your agent can repair them.',
        },
    });
    expect(readFileSync(file, 'utf8')).toBe('{ "name": ');
});
