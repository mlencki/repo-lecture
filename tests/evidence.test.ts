import { execFileSync } from 'node:child_process';
import { readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { KINDS } from '../engine/scenes/schemas.ts';
import { createCache } from '../engine/server/files/cache.ts';
import { checkLesson } from '../engine/server/lesson/check.ts';
import { resolveEvidence } from '../engine/server/lesson/evidence.ts';
import { findStaleExcerpts } from '../engine/server/lesson/freshness.ts';
import { readFilmSummary } from '../engine/server/lesson/published-film.ts';
import { findSecret } from '../engine/server/target/secrets.ts';
import { copyDemo, course, publish } from './helpers.ts';

const ID = '01-01-an-order';
const NONE =
    'says something about the target without evidence: give "evidence", or "general": true when it is not about the target';

function changed(change: (lesson: any) => void, demo = copyDemo()) {
    const file = join(demo.dir, 'lessons', `${ID}.json`);
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    change(lesson);
    writeFileSync(file, JSON.stringify(lesson));
    return { ...demo, c: course(demo.env) };
}
const edit = (file: string, how: (text: string) => string) => writeFileSync(file, how(readFileSync(file, 'utf8')));

test('what a segment stands on: its evidence, the lines it shows, the picture it keeps, or nothing', () => {
    const { c } = changed((lesson) => delete lesson.segments[5].evidence);
    const lesson = JSON.parse(readFileSync(c.lessonFile(ID), 'utf8'));
    const shown = (lines: number[]) => [{ file: 'src/orders/create.js', lines, level: 'read' }];
    expect(resolveEvidence(lesson)).toEqual([
        'general',
        shown([5, 6]),
        shown([7, 9]),
        shown([7, 9]),
        shown([10, 11]),
        null,
    ]);
});

test('a segment with a picture that shows no lines needs evidence, or the word that it is not about the target', () => {
    expect(checkLesson(changed((lesson) => delete lesson.segments[5].evidence).c, ID).errors).toEqual([
        `segment 6: ${NONE}`,
    ]);
    expect(checkLesson(changed((lesson) => delete lesson.segments[0].general).c, ID).errors).toEqual([
        `segment 1: ${NONE}`,
    ]);
});

test('a picture the tool measures itself is what the sentences over it stand on, as long as it stays', () => {
    const { heatmap, history } = KINDS;
    const kept = { say: 'And this is the second sentence about the same picture of the code.' };
    const over = (scene: object, more: object = {}) =>
        checkLesson(changed((lesson) => lesson.segments.splice(1, 0, { ...kept, scene, ...more }, kept, kept)).c, ID)
            .errors;
    expect(over(heatmap.meta.example)).toEqual([]);
    expect(over(heatmap.meta.example, { general: true })).toEqual([]);
    // The demo has no git: the moments of a history are then the author's own words, and need evidence.
    expect(over(history.meta.example)).toEqual([`segment 2: ${NONE}`]);
    const moments = history.meta.example.moments.map((moment) => ({ ...moment, commit: 'abcdef1' }));
    const lesson = { segments: [{ scene: { ...history.meta.example, moments } }, {}, { general: true }, {}] };
    expect(resolveEvidence(lesson as unknown as Parameters<typeof resolveEvidence>[0])).toEqual([
        'measured',
        'measured',
        'general',
        null,
    ]);
});

test('a course may ask for advice only: then a statement without evidence is a warning', () => {
    const { c, dir } = changed((lesson) => delete lesson.segments[5].evidence);
    edit(join(dir, 'course.json'), (text) => JSON.stringify({ ...JSON.parse(text), evidence: 'advise' }));
    expect(checkLesson(c, ID)).toEqual({ errors: [], warnings: [`segment 6: ${NONE}`] });
});

test.each([
    [
        'lines beyond the end of the file',
        { file: 'src/payments.js', lines: [3, 40], level: 'read' },
        'segment 6: evidence: lines 3 to 40 are not inside src/payments.js, which has 7',
    ],
    [
        'a file that is not in the target',
        { file: 'src/none.js', lines: [1, 2], level: 'read' },
        'segment 6: evidence: src/none.js is not in the target',
    ],
    [
        'a file outside the target',
        { file: '../course.json', lines: [1, 2], level: 'guess' },
        'segment 6: evidence: ../course.json is outside the target',
    ],
    [
        'a secrets file',
        { file: '.env', lines: [1, 1], level: 'read' },
        'segment 6: evidence: .env is a secrets file and is never shown',
    ],
    [
        'something run without saying what',
        { file: 'src/payments.js', lines: [3, 6], level: 'ran' },
        'segment 6: evidence.0.command: the level ran needs the command that was run',
    ],
])('evidence that does not hold: %s', (_name, evidence, message) => {
    const { c, target } = changed((lesson) => (lesson.segments[5].evidence = [evidence]));
    writeFileSync(join(target, '.env'), 'KEY=1\n');
    expect(checkLesson(c, ID).errors).toEqual([message]);
});

test('a secret is refused wherever it stands: in what is said, in a scene, in the lines of code on the screen', () => {
    // Made up, in the shape of the real thing.
    const token = `ghp_${'a1B2'.repeat(9)}`;
    expect(findSecret(`the token is ${token}`)).toBe('a GitHub token');
    expect(findSecret('The handler reads the token from the request and checks it.')).toBeNull();
    const said = changed((lesson) => (lesson.segments[5].scene.points[0] = `Use ${token}`));
    expect(checkLesson(said.c, ID).errors).toEqual([
        'segment 6: what is said or shown looks like a secret (a GitHub token)',
    ]);
    const shown = changed(() => {});
    edit(join(shown.target, 'src/orders/create.js'), (text) => text.replace("'Cart is empty'", `'${token}'`));
    expect(checkLesson(shown.c, ID).errors).toEqual(
        expect.arrayContaining(['segment 3: what is said or shown looks like a secret (a GitHub token)']),
    );
    expect(JSON.stringify(checkLesson(shown.c, ID))).not.toContain(token);
});

test('a film remembers what it stood on, and the lesson is stale when those lines change', async () => {
    const { c, target } = changed(() => {});
    const film = await publish(c, ID);
    expect(film.cited.map(({ file, lines }) => `${file} ${lines.join('-')}`)).toEqual([
        'src/orders/create.js 5-6',
        'src/orders/create.js 7-9',
        'src/orders/create.js 10-11',
        'src/orders/create.js 7-11',
        'src/orders/store.js 5-8',
    ]);
    expect(checkLesson(c, ID).warnings).toEqual([]);
    // A line added below everything cited changes nothing; one changed inside does.
    edit(join(target, 'src/orders/create.js'), (text) => `${text}// the end\n`);
    expect(checkLesson(c, ID).warnings).toEqual([]);
    edit(join(target, 'src/orders/create.js'), (text) => text.replace('422', '400'));
    expect(checkLesson(c, ID).warnings).toEqual([
        'the target changed since the film was made: src/orders/create.js 7-9, src/orders/create.js 7-11; write what is no longer true again, and build it',
    ]);
});

test('a segment that stands on a guess says so on the stage', async () => {
    const { c } = changed(
        (lesson) => (lesson.segments[5].evidence = [{ file: 'src/orders/create.js', lines: [10, 11], level: 'guess' }]),
    );
    expect((await publish(c, ID)).segments.map((segment) => segment.guess)).toEqual([
        false,
        false,
        false,
        false,
        false,
        true,
    ]);
});

test('a lesson of code and nothing else, or of one kind of picture again and again, gets a warning', () => {
    const code = (first: number) => ({
        say: 'The handler goes on with the next of its lines, one after another.',
        scene: { type: 'code', file: 'src/orders/create.js', lines: [5, first] },
    });
    const only = changed((lesson) => (lesson.segments = [6, 8, 10, 12].map(code)));
    expect(checkLesson(only.c, ID).warnings).toEqual([
        'the lesson is only code: a picture of what the code does would help',
    ]);
    const mostly = changed((lesson) => (lesson.segments = [lesson.segments[0], ...[6, 8, 10, 12].map(code)]));
    expect(checkLesson(mostly.c, ID).warnings).toEqual(['4 of 5 scenes are code: another kind of picture would help']);
});

test('the word "general" covers its own segment only: what is said next without a picture needs its own', () => {
    const demo = copyDemo();
    const file = join(demo.dir, 'lessons', `${ID}.json`);
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    lesson.segments.splice(1, 0, { say: 'Payments are tried five times, and then the order is deleted for good.' });
    writeFileSync(file, JSON.stringify(lesson));
    expect(checkLesson(course(demo.env), ID).errors).toEqual([
        'segment 2: says something about the target without evidence: give "evidence", or "general": true when it is not about the target',
    ]);
    lesson.segments[1].general = true;
    writeFileSync(file, JSON.stringify(lesson));
    expect(checkLesson(course(demo.env), ID).errors).toEqual([]);
});

test('a statement may stand on a commit: it must be one of the target, and the film cites no lines for it', async () => {
    const demo = copyDemo();
    const git = (...args: string[]) =>
        execFileSync('git', ['-C', demo.target, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
            encoding: 'utf8',
        }).trim();
    git('init', '-q');
    git('add', '.');
    git('commit', '-qm', 'Orders come before the charge');
    const standing = (evidence: object) => changed((lesson) => (lesson.segments[5].evidence = [evidence]), demo).c;
    const commit = git('rev-parse', '--short=8', 'HEAD');
    const c = standing({ commit, level: 'guess' });
    expect(checkLesson(c, ID).errors).toEqual([]);
    const film = await publish(c, ID);
    expect(film.segments[5].guess).toBe(true);
    expect(film.cited.every(({ file }) => file === 'src/orders/create.js')).toBe(true);
    expect(checkLesson(standing({ commit: '0123456789', level: 'read' }), ID).errors).toEqual([
        'segment 6: evidence: the target has no commit 0123456789',
    ]);
    expect(checkLesson(standing({ file: 'src/payments.js', level: 'read' }), ID).errors).toEqual([
        'segment 6: evidence.0: evidence is a file with its lines, or a commit, each with its level',
    ]);
});

test('a picture of the shape of a file is no evidence for what is said over it', () => {
    const lesson = { segments: [{ scene: KINDS.outline.meta.example }, {}] };
    expect(resolveEvidence(lesson as unknown as Parameters<typeof resolveEvidence>[0])).toEqual([null, null]);
});

test('what is known of a film is read again when another takes its place, and one that is no film is told as broken', async () => {
    const { c, dir } = changed(() => {});
    expect(readFilmSummary(c, ID)).toBeNull();
    const film = await publish(c, ID);
    expect(readFilmSummary(c, ID)).toMatchObject({ narrated: false, seconds: film.total });
    edit(join(dir, `lessons/${ID}.json`), (text) =>
        JSON.stringify({ ...JSON.parse(text), segments: JSON.parse(text).segments.slice(0, 5) }),
    );
    const shorter = await publish(c, ID);
    expect(shorter.total).toBeLessThan(film.total);
    expect(readFilmSummary(c, ID)).toMatchObject({ seconds: shorter.total });
    const broken = join(dir, 'versions', ID, '2/film.json');
    writeFileSync(broken, '{}');
    utimesSync(broken, new Date(), new Date(Date.now() + 5000));
    expect(readFilmSummary(c, ID)).toMatchObject({ unreadable: 'broken' });
});

test('what was made from a file is kept while its mark stays, and made each time when there is no mark', () => {
    const keep = createCache<number>();
    let made = 0;
    const ask = (key: string, mark: string) => keep(key, mark, () => ++made);
    expect([ask('a', 'one'), ask('a', 'one'), ask('b', 'one'), ask('a', 'two'), ask('a', 'one')]).toEqual([
        1, 1, 2, 3, 4,
    ]);
    expect([ask('a', ''), ask('a', '')]).toEqual([5, 6]);
});

test('a lesson is about changed code as soon as git no longer has its file, though the file stays as it was', async () => {
    const { target, env } = copyDemo();
    const c = course(env);
    const git = (...args: string[]) => execFileSync('git', ['-C', target, ...args], { stdio: 'pipe' });
    git('init', '-q');
    git('add', '.');
    await publish(c, '01-01-an-order');
    expect(findStaleExcerpts(c, '01-01-an-order')).toEqual([]);
    git('rm', '-q', '--cached', 'src/orders/create.js');
    expect(findStaleExcerpts(c, '01-01-an-order')).toContainEqual(expect.stringMatching(/^src\/orders\/create\.js /));
});
