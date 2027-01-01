import { mkdirSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { createDevFront } from '../engine/server/http/front.ts';
import { copyDemo, course, publish, ROOT, served } from './helpers.ts';

test('the api names the course and its target', async () => {
    const { get } = await served({ bare: true });
    const { status, body } = await get('/api/state');
    expect(status).toBe(200);
    expect(JSON.parse(body)).toMatchObject({ id: 'demo', name: 'demo', target: 'demo' });
});

test('a request with a foreign Host is refused', async () => {
    const { get } = await served({ bare: true });
    for (const path of ['/', '/api/state']) expect((await get(path, { host: 'evil.example' })).status, path).toBe(403);
    // A name that only begins as this computer's does is another computer's.
    for (const host of ['localhost.evil.example', 'localhost.evil.example:8600', 'evil.example:localhost'])
        expect((await get('/api/state', { host })).status, host).toBe(403);
    expect((await get('/api/state', { host: '127.0.0.1:9' })).status).toBe(200);
});

test('a request sent by the page of another site is refused, and so is one by another program of this computer', async () => {
    const { get, port } = await served({ bare: true });
    expect((await get('/api/state', { origin: `http://localhost:${port}` })).status).toBe(200);
    // The page is from the address it asks. Another port of this computer is the page of another program; a page
    // in a frame without rights, or opened from a file, says `null`.
    for (const origin of [
        'https://evil.example',
        `http://localhost:${port + 1}`,
        'http://localhost',
        `http://127.0.0.1:${port}`,
        'null',
        'not an address',
        '',
    ])
        expect((await get('/api/state', { origin })).status, origin).toBe(403);
    // What stands between the viewer and this server may name it otherwise, as long as it names it the same in both.
    expect((await get('/api/state', { host: '127.0.0.1:9', origin: 'http://127.0.0.1:9' })).status).toBe(200);
});

test('nothing of the course, the target or the tool has an address', async () => {
    const { get } = await served();
    for (const path of [
        '/course.json',
        '/../package.json',
        '/api/../course.json',
        '/api/nothing',
        '/target/src/carts.js',
    ]) {
        const { status, body } = await get(path);
        expect([403, 404], path).toContain(status);
        expect(body, path).not.toMatch(/"name"|createOrder/);
    }
});

/** The address of the script in the built page. */
const scriptIn = (html: string) => html.match(/src="\.(\/assets\/[^"]+\.js)"/)?.[1] ?? '';

test('the built page is served with its script, which a browser may keep', async () => {
    const { get } = await served();
    const html = await get('/');
    expect([html.status, html.type, html.headers['cache-control']]).toEqual([
        200,
        'text/html; charset=utf-8',
        'no-store',
    ]);
    expect(html.body).toContain('<div id="root">');
    const script = await get(scriptIn(html.body));
    expect([script.status, script.type]).toEqual([200, 'text/javascript; charset=utf-8']);
    expect(script.headers['cache-control']).toContain('immutable');
});

test('for work on the tool a file of the page is compiled when it is asked for', async () => {
    const { get } = await served({ front: createDevFront });
    expect((await get('/')).body).toContain('<div id="root">');
    const script = await get('/main.tsx');
    expect([script.status, script.type]).toEqual([200, expect.stringContaining('javascript')]);
    expect(script.body).not.toContain('</div>');
});

test('the compiler does not hand out files of the course or the target', async () => {
    const { dir, target, env } = copyDemo();
    const { get } = await served({ front: createDevFront }, env);
    // The compiler does serve the tool's own engine, which the page is made of, and nothing above it.
    const plain = [
        '/course.json',
        '/../package.json',
        '/../../package.json',
        '/%2e%2e/%2e%2e/package.json',
        '/target/src/carts.js',
        '/.env',
        '/../.npmrc',
    ];
    // A file may be asked for as text, as an address or as a module: none of the ways opens what is not the page's.
    const asked = [
        `/@fs${dir}/course.json`,
        `/@fs${target}/src/carts.js`,
        `/@fs${ROOT}/package.json`,
        `/@fs${ROOT}/.npmrc`,
    ].flatMap((path) => [path, `${path}?raw`, `${path}?import&raw`, `${path}?url`, `${path}?inline`]);
    for (const path of [...asked, '/@fs/etc/hostname', '/@fs/etc/hostname?raw', ...plain]) {
        const { status, body } = await get(path);
        expect([403, 404], path).toContain(status);
        expect(body, path).not.toMatch(/"name"|The cart of a user|createOrder|ignore-scripts/);
    }
});

const ID = '01-01-an-order';

test('a film is served once the lesson is published, and only under the id of a lesson', async () => {
    const demo = copyDemo();
    const { get } = await served({ bare: true }, demo.env);
    expect((await get(`/api/lessons/${ID}/film`)).status).toBe(404);
    await publish(course(demo.env), ID);
    const film = await get(`/api/lessons/${ID}/film`);
    expect(film.status).toBe(200);
    expect(JSON.parse(film.body).id).toBe(ID);
    for (const id of ['..', '%2e%2e', 'x', '01-01-an-order%2f..'])
        expect((await get(`/api/lessons/${id}/film`)).status, id).toBe(404);
});

test('the narration is served whole and in ranges, so that a player can seek', async () => {
    const demo = copyDemo();
    for (const file of ['film.json', 'narration.wav']) {
        mkdirSync(join(demo.dir, 'versions', ID, '1'), { recursive: true });
        writeFileSync(join(demo.dir, 'versions', ID, '1', file), '0123456789');
    }
    const voice = `/api/lessons/${ID}/voice`;
    const { get } = await served({ bare: true }, demo.env);
    const whole = await get(voice);
    expect([whole.status, whole.body, whole.type, whole.headers['accept-ranges']]).toEqual([
        200,
        '0123456789',
        'audio/wav',
        'bytes',
    ]);
    const part = await get(voice, { range: 'bytes=2-5' });
    expect([part.status, part.body, part.headers['content-range']]).toEqual([206, '2345', 'bytes 2-5/10']);
    const tail = await get(voice, { range: 'bytes=7-' });
    expect([tail.status, tail.body]).toEqual([206, '789']);
    expect((await get(voice, { range: 'bytes=20-30' })).status).toBe(416);
    for (const version of ['2', '../1', 'draft'])
        expect((await get(`${voice}?version=${version}`)).status, version).toBe(404);
});

test('a request another site makes without saying who it is, as for a sound or a picture, is refused', async () => {
    const { get } = await served({ bare: true });
    // `same-site` is another port of this computer: the page of another program, as far as this one knows.
    for (const site of ['cross-site', 'same-site'])
        expect((await get('/api/state', { 'sec-fetch-site': site })).status, site).toBe(403);
    for (const site of ['same-origin', 'none'])
        expect((await get('/api/state', { 'sec-fetch-site': site })).status, site).toBe(200);
});

test('a page that says it is of another site is refused, also when its Origin is this address', async () => {
    const { port, get } = await served({ bare: true });
    // Such as https on the port that is asked: the scheme is no part of what is compared.
    const origin = `https://localhost:${port}`;
    expect((await get('/api/state', { origin, 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect(
        (await get('/api/state', { origin: `http://localhost:${port}`, 'sec-fetch-site': 'same-origin' })).status,
    ).toBe(200);
});

test('the socket over which the compiler tells an open page of changes is behind the same gate', async () => {
    const { get, port } = await served({ front: createDevFront });
    // The compiler asks a page for a word only its own script knows; with it, it would let any page in.
    const token = (await get('/@vite/client')).body.match(/wsToken = "([^"]+)"/)?.[1];
    expect(token).toBeTruthy();
    const opened = (headers: Record<string, string>) =>
        new Promise<boolean>((done) => {
            const call = request({
                host: '127.0.0.1',
                port,
                path: `/?token=${token}`,
                headers: {
                    host: `localhost:${port}`,
                    connection: 'Upgrade',
                    upgrade: 'websocket',
                    'sec-websocket-version': '13',
                    'sec-websocket-key': Buffer.from('0123456789abcdef').toString('base64'),
                    'sec-websocket-protocol': 'vite-hmr',
                    ...headers,
                },
            });
            call.on('upgrade', (_response, socket) => {
                socket.destroy();
                done(true);
            });
            call.on('error', () => done(false));
            call.on('response', () => done(false));
            call.end();
        });
    expect(await opened({ origin: `http://localhost:${port}` })).toBe(true);
    expect(await opened({ origin: 'https://evil.example' })).toBe(false);
    expect(await opened({ origin: `http://localhost:${port + 1}` })).toBe(false);
    expect(await opened({ origin: `http://localhost:${port}`, host: 'evil.example' })).toBe(false);
});

test('a write that does not say where it is from is refused; a question is answered', async () => {
    const { put, get, port } = await served({ bare: true });
    const asked = { kind: 'write-lesson', lesson: ID };
    const without = (headers: Record<string, string>) =>
        new Promise<number>((done, failed) => {
            const call = request(
                {
                    host: '127.0.0.1',
                    port,
                    path: '/api/queue',
                    method: 'POST',
                    headers: { host: `localhost:${port}`, 'content-type': 'application/json', ...headers },
                },
                (response) => {
                    response.resume();
                    done(response.statusCode ?? 0);
                },
            );
            call.on('error', failed);
            call.end(JSON.stringify(asked));
        });
    expect(await without({})).toBe(403);
    expect(JSON.parse((await get('/api/state')).body).queue).toEqual([]);
    expect(await without({ 'sec-fetch-site': 'same-origin' })).toBe(200);
    expect((await put('POST', '/api/queue', { ...asked, comment: 'again' })).status).toBe(200);
});

test('a link on another website opens the page, and nothing else of this server', async () => {
    const { get } = await served();
    const followed = { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' };
    expect((await get('/?course=demo', followed)).status).toBe(200);
    expect((await get('/', { ...followed, host: 'evil.example' })).status).toBe(403);
    for (const path of ['/api/state', scriptIn((await get('/')).body), `/api/lessons/${ID}/voice`])
        expect((await get(path, followed)).status, path).toBe(403);
    // In a frame, or asked for by a script, it is not a link somebody followed.
    const others: Record<string, string>[] = [
        { 'sec-fetch-dest': 'iframe' },
        { 'sec-fetch-mode': 'no-cors' },
        { origin: 'https://evil.example' },
    ];
    for (const other of others)
        expect((await get('/', { ...followed, ...other })).status, JSON.stringify(other)).toBe(403);
});

test('every answer says what the page may load, and that it is shown in no frame', async () => {
    const { get } = await served();
    for (const path of ['/', scriptIn((await get('/')).body), '/api/state', '/api/nothing']) {
        const { headers } = await get(path);
        expect(headers['x-content-type-options'], path).toBe('nosniff');
        expect(headers['referrer-policy'], path).toBe('same-origin');
        expect(headers['content-security-policy'], path).toMatch(/^default-src 'none'; .*frame-ancestors 'none'/);
        expect(headers['content-security-policy'], path).not.toMatch(/unsafe-|nonce-|blob:|https?:|\*/);
    }
});

test('an address that names a version which is no number is not answered with another one', async () => {
    const demo = copyDemo();
    const { get } = await served({ bare: true }, demo.env);
    await publish(course(demo.env), ID);
    expect((await get(`/api/lessons/${ID}/film?version=1`)).status).toBe(200);
    for (const version of ['', '0', '-1', 'x', '1.5', '../1'])
        expect((await get(`/api/lessons/${ID}/film?version=${version}`)).status, version).toBe(404);
});
