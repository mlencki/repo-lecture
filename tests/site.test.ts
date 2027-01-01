import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { addNote } from '../engine/server/course/notes.ts';
import { addRequest } from '../engine/server/course/queue/add.ts';
import { prepareDraft } from '../engine/server/lesson/prepare.ts';
import { copyDemo, course, lecture, publish, voiced } from './helpers.ts';

const ID = '01-01-an-order';

test('a course without a film makes no site, and says why', () => {
    const { env, dir } = copyDemo();
    const { status, stderr } = lecture(env, 'site', '--yes');
    expect([status, stderr]).toEqual([1, expect.stringContaining('no lesson of this course has a film yet')]);
    expect(existsSync(join(dir, 'site'))).toBe(false);
});

test('the site of a course is files alone, and holds nothing private', async () => {
    const { env, dir } = copyDemo();
    const c = course(env);
    writeFileSync(join(dir, 'profile.json'), JSON.stringify({ about: 'PRIVATE words about me' }));
    addNote(c, { lesson: ID, time: 1, text: 'PRIVATE note', kind: 'note' });
    addRequest(c, { kind: 'write-lesson', lesson: ID, comment: 'PRIVATE request' });
    writeFileSync(
        join(dir, 'progress.json'),
        JSON.stringify({ watched: { [ID]: '2026-01-02' }, replies: { [ID]: { 1: false } } }),
    );
    voiced(dir, ID, 1);
    await publish(c, ID);
    // A lesson of a module the viewer left out, and a draft nobody was given.
    const programme = JSON.parse(readFileSync(join(dir, 'programme.json'), 'utf8'));
    const left = '02-01-the-application';
    programme.modules[1].depth = 'skip';
    writeFileSync(join(dir, 'programme.json'), JSON.stringify(programme));
    const lesson = JSON.parse(readFileSync(join(dir, `lessons/${ID}.json`), 'utf8'));
    writeFileSync(join(dir, `lessons/${left}.json`), JSON.stringify({ ...lesson, id: left, title: 'PRIVATE lesson' }));
    await publish(c, left);
    writeFileSync(
        join(dir, 'lessons/03-01-a-draft.json'),
        JSON.stringify({ ...lesson, id: '03-01-a-draft', title: 'PRIVATE draft' }),
    );
    await prepareDraft(c, '03-01-a-draft');
    // Asked without a yes, it says what everybody could read and writes nothing.
    const asked = lecture(env, 'site');
    expect(asked.stdout).toContain('  src/orders/create.js\n');
    expect(existsSync(join(dir, 'site'))).toBe(false);
    const { status, stdout, stderr } = lecture(env, 'site', '--yes');
    expect([status, stderr]).toEqual([0, '']);
    expect(stdout).toContain('site/public  1 lesson\n');
    const out = join(dir, 'site/public');
    const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
    for (const file of files)
        expect(readFileSync(join(file.parentPath, file.name)).includes('PRIVATE'), file.name).toBe(false);
    expect(readdirSync(join(out, 'lessons'))).toEqual([ID]);
    expect(JSON.parse(readFileSync(join(out, 'course.json'), 'utf8')).documents).toMatchObject({
        profile: null,
        progress: null,
    });
    // The page knows from its document that no server is behind it, and has there the policy a host does not send.
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    expect(html).toMatch(/<html [^>]*data-site/);
    const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
    expect(policy).toMatch(/^default-src 'none'; script-src 'self'; style-src 'self';/);
    expect(policy).not.toMatch(/unsafe-|https?:|\*/);
    expect(readdirSync(join(out, 'lessons', ID)).sort()).toEqual(['film.json', 'narration.m4a']);
    expect(readdirSync(join(out, 'licences')).sort()).toEqual([
        'atkinson-hyperlegible.txt',
        'fira-code.txt',
        'packages.md',
        'sora.txt',
        'themes.txt',
    ]);

    // Made again, it takes the place of what it made before and leaves a file of the owner alone.
    writeFileSync(join(out, 'CNAME'), 'example.org');
    writeFileSync(join(out, 'assets/old.js'), '');
    expect(lecture(env, 'site', '--yes').status).toBe(0);
    expect([existsSync(join(out, 'CNAME')), existsSync(join(out, 'assets/old.js'))]).toEqual([true, false]);
}, 90_000);

test('what the agent wrote of a part the viewer skipped is not on the site, nor is anything nobody decided to show', async () => {
    const { env, dir } = copyDemo();
    const read = (name: string) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
    const write = (name: string, value: unknown) => writeFileSync(join(dir, name), JSON.stringify(value));
    const map = read('map.json');
    const secret = { about: 'SKIPPED', source: { file: 'src/payments.js', lines: [1, 2] } };
    map.modules[1].about = 'SKIPPED';
    map.risks.push(secret);
    map.entries.push({ name: 'SKIPPED', ...secret });
    map.unknown.push('SKIPPED');
    map.terms.push({ word: 'SKIPPED', means: 'SKIPPED' });
    write('map.json', map);
    const chapter = {
        summary: 'About orders',
        modules: [],
        entries: [],
        flows: [],
        risks: [secret],
        unknown: [],
        terms: [],
    };
    mkdirSync(join(dir, 'map'));
    write('map/orders.json', {
        ...chapter,
        modules: [
            { id: 'create', name: 'Creating', about: 'KEPT', paths: ['src/orders/create.js'] },
            { id: 'both', name: 'SKIPPED', about: 'SKIPPED', paths: ['src/orders/create.js', 'src/payments.js'] },
        ],
        risks: [secret, { about: 'KEPT', source: { file: 'src/orders/create.js', lines: [1, 2] } }],
    });
    write('map/shop.json', { ...chapter, summary: 'SKIPPED' });
    mkdirSync(join(dir, 'facts'));
    const file = (path: string) => ({ source: { file: path }, language: 'JavaScript', lines: 9 });
    write('facts/tree.json', { files: [file('src/orders/create.js'), file('src/payments.js')] });
    const programme = read('programme.json');
    programme.modules[1].depth = 'skip';
    programme.modules[0].lessons[0].outline = {
        points: ['A point'],
        shows: [{ file: 'src/payments.js' }],
        scenes: ['code'],
    };
    write('programme.json', programme);
    write('course.json', { name: 'demo', spoken: { SKIPPED: 'skipped' } });
    await publish(course(env), ID);

    const asked = lecture(env, 'site').stdout;
    expect(asked).toContain('The shop around them');
    expect(asked).toContain(map.summary);
    expect(lecture(env, 'site', '--yes')).toMatchObject({ status: 0 });
    const text = readFileSync(join(dir, 'site/public/course.json'), 'utf8');
    expect(text).not.toMatch(/SKIPPED|payments\.js/);
    const shown = JSON.parse(text);
    expect(shown.documents.map.modules.map(({ id }: any) => id)).toEqual(['orders']);
    expect(shown.documents.map.risks).toHaveLength(1);
    expect(shown.moduleMaps).toMatchObject({ orders: { risks: [{ about: 'KEPT' }], modules: [{ id: 'create' }] } });
    expect(Object.keys(shown.moduleMaps)).toEqual(['orders']);
    expect(shown.sizes).toEqual({ orders: 9 });

    // With nothing skipped the map is there whole, and its files are named before the yes.
    programme.modules[1].depth = 'overview';
    write('programme.json', programme);
    expect(lecture(env, 'site').stdout).toContain('  src/payments.js\n');
    expect(lecture(env, 'site', '--yes')).toMatchObject({ status: 0 });
    expect(JSON.parse(readFileSync(join(dir, 'site/public/course.json'), 'utf8')).documents.map).toEqual(map);
}, 60_000);

test('no site is made of a lesson that no longer passes the check, or of a course that says a secret', async () => {
    const { env, dir, target } = copyDemo();
    await publish(course(env), ID);
    const map = JSON.parse(readFileSync(join(dir, 'map.json'), 'utf8'));
    writeFileSync(
        join(dir, 'map.json'),
        JSON.stringify({ ...map, summary: `The key is ${'AKIA'}${'IOSFODNN7EXAMPLE'}.` }),
    );
    writeFileSync(join(target, 'src/orders/create.js'), 'gone\n');
    const { status, stderr } = lecture(env, 'site', '--yes');
    expect(status).toBe(1);
    expect(stderr).toMatch(/what the course says of the code holds an? /);
    expect(stderr).toMatch(new RegExp(`${ID}: .*create\\.js`));
    expect(existsSync(join(dir, 'site'))).toBe(false);
});

test('no site is made of a course that has an error; one about code that changed is made, and says so', async () => {
    const { env, dir, target } = copyDemo();
    await publish(course(env), ID);
    const file = join(target, 'src/orders/create.js');
    writeFileSync(file, readFileSync(file, 'utf8').replace('422', '400'));
    const warning = `warning ${ID}: the code it is about has changed`;
    expect(lecture(env, 'site').stderr).toContain(warning);
    expect(lecture(env, 'site', '--yes')).toMatchObject({ status: 0, stderr: expect.stringContaining(warning) });
    expect(readdirSync(join(dir, 'site/public/lessons'))).toEqual([ID]);
    const map = JSON.parse(readFileSync(join(dir, 'map.json'), 'utf8'));
    map.modules[0].paths = ['src/nowhere'];
    writeFileSync(join(dir, 'map.json'), JSON.stringify(map));
    const { status, stderr } = lecture(env, 'site', '--yes');
    expect([status, stderr]).toEqual([
        1,
        expect.stringContaining('map.json: modules.0.paths.0: src/nowhere is not in the target'),
    ]);
});

test('a site that cannot be made leaves the one before as it was', async () => {
    const { env, dir } = copyDemo();
    const c = course(env);
    voiced(dir, ID, 1);
    await publish(c, ID);
    const out = join(dir, 'site/public');
    mkdirSync(join(out, 'lessons'), { recursive: true });
    writeFileSync(join(out, 'lessons/before'), 'the site before');
    // The voice that was published is no sound any more: ffmpeg refuses it, after the page was built.
    writeFileSync(join(dir, 'versions', ID, '1/narration.wav'), 'no sound');
    const { status, stderr } = lecture(env, 'site', '--yes');
    expect([status, stderr]).toEqual([1, expect.stringContaining('the voice could not be written')]);
    expect(readdirSync(join(dir, 'site'))).toEqual(['public']);
    expect(readFileSync(join(out, 'lessons/before'), 'utf8')).toBe('the site before');
}, 60_000);

const PICTURE = 'docs/plan.svg';

/** The demo with a lesson of these scenes, given to the viewer. */
async function withScenes(scenes: object[], files: Record<string, string> = {}) {
    const { env, dir, target } = copyDemo();
    for (const [name, text] of Object.entries(files)) {
        mkdirSync(dirname(join(target, name)), { recursive: true });
        writeFileSync(join(target, name), text);
    }
    const lessonFile = join(dir, `lessons/${ID}.json`);
    const lesson = JSON.parse(readFileSync(lessonFile, 'utf8'));
    for (const [index, scene] of scenes.entries())
        Object.assign(lesson.segments[index + 1], {
            scene,
            evidence: [{ level: 'read', file: 'src/orders/create.js', lines: [1, 2] }],
        });
    writeFileSync(lessonFile, JSON.stringify(lesson));
    await publish(course(env), ID);
    const published = join(dir, 'versions', ID, '1/film.json');
    const film = () => JSON.parse(readFileSync(published, 'utf8'));
    const damage = (change: (film: any) => void) => {
        const changed = film();
        change(changed);
        writeFileSync(published, JSON.stringify(changed));
    };
    return { env, dir, film, damage };
}

test('every file a film names is told before the yes and after it, and the film holds only what is drawn', async () => {
    const { env, dir, film, damage } = await withScenes(
        [
            { type: 'heatmap', marks: [{ path: 'docs', label: 'what it says of itself' }] },
            { type: 'picture', file: PICTURE, shows: 'The plan' },
            { type: 'summary', points: ['What src/named/in-words.js does', 'Nothing more'] },
        ],
        {
            [PICTURE]: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
            'src/named/in-words.js': 'export const a = 1;\n',
            'src/measured.js': 'export const b = 1;\n',
        },
    );
    damage((changed) => {
        changed.private = 'PRIVATE';
        changed.segments[0].private = 'PRIVATE';
    });
    const asked = lecture(env, 'site').stdout;
    expect(asked).toContain(`  ${PICTURE}\n`);
    const [, named] = asked.split('The site names these too, without their code:\n');
    expect(named).toContain('  src/named/in-words.js\n');
    expect(named).toContain('  src/measured.js\n');
    expect(named).toMatch(/With --yes the site is made/);
    const made = lecture(env, 'site', '--yes');
    expect([made.status, made.stderr]).toEqual([0, '']);
    // The list it was made with stands above the line that says where it is.
    const list = (printed: string) => printed.trimEnd().split('\n').slice(0, -1);
    expect(list(made.stdout)).toEqual(list(asked));
    const text = readFileSync(join(dir, 'site/public/lessons', ID, 'film.json'), 'utf8');
    expect(text).not.toContain('PRIVATE');
    const { cited, private: _private, ...drawn } = film();
    delete drawn.segments[0].private;
    expect(cited).not.toEqual([]);
    expect(JSON.parse(text)).toEqual({ ...drawn, cited: [] });
}, 60_000);

test('a file the plan, the map or an address in a film names is told too, also one with a space in its name', async () => {
    const files = ['docs/a guide.md', 'src/in-plan.js', 'src/deep/in-address.js', 'src/unnamed.js'];
    const { env, dir } = await withScenes(
        [{ type: 'summary', points: ['https://example.com/blob/main/src/deep/in-address.js#L3 has it'] }],
        Object.fromEntries(files.map((file) => [file, 'export {};\n'])),
    );
    const write = (name: string, change: (document: any) => void) => {
        const document = JSON.parse(readFileSync(join(dir, name), 'utf8'));
        change(document);
        writeFileSync(join(dir, name), JSON.stringify(document));
    };
    write('programme.json', ({ modules }) => {
        modules[0].lessons[0].outline = { points: ['What (src/in-plan.js) is for'], shows: [], scenes: ['code'] };
    });
    write('map.json', (map) => (map.summary = 'It is told in docs/a guide.md, for everybody.'));
    const { stdout } = lecture(env, 'site');
    const [, named] = stdout.split('The site names these too, without their code:\n');
    for (const file of files.slice(0, 3)) expect(named).toContain(`  ${file}\n`);
    expect(named).toContain('  src/deep\n');
    expect(stdout).not.toContain('src/unnamed.js');
});

test('a film that shows a secret makes no site: in a line of code, in a picture, in its title', async () => {
    const { env, dir, damage } = await withScenes([]);
    const token = `ghp_${'a1B2'.repeat(9)}`;
    const drawn = (text: string) => ({
        lines: [
            [
                { text: text.slice(0, 9), kind: 'plain' },
                { text: text.slice(9), kind: 'string' },
            ],
        ],
    });
    const shown: Record<string, (film: any) => void> = {
        line: (film) => (film.code['src/orders/create.js'] = drawn(token)),
        picture: (film) => {
            film.code = {};
            const data = Buffer.from(`<svg>${token}</svg>`).toString('base64');
            film.pictures = { 'a.svg': { data: `data:image/svg+xml;base64,${data}`, width: 1, height: 1 } };
        },
        title: (film) => {
            film.pictures = {};
            film.title = token;
        },
    };
    for (const [place, damages] of Object.entries(shown)) {
        damage(damages);
        expect(lecture(env, 'site', '--yes'), place).toMatchObject({
            status: 1,
            stderr: expect.stringContaining(`${ID}: it shows a GitHub token`),
        });
    }
    expect(existsSync(join(dir, 'site'))).toBe(false);
}, 60_000);

test('a kind of scene that was turned off since is still on the site of a lesson that has it', async () => {
    const { env, dir } = await withScenes([]);
    writeFileSync(join(dir, 'course.json'), JSON.stringify({ name: 'demo', without: ['code'] }));
    expect(lecture(env, 'check', ID).status).toBe(1);
    expect(lecture(env, 'site', '--yes')).toMatchObject({ status: 0, stderr: '' });
}, 60_000);
