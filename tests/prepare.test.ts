import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { narrationHash } from '../engine/server/lesson/narration.ts';
import { prepareDraft } from '../engine/server/lesson/prepare.ts';
import { Film } from '../engine/shared/lesson/film.ts';
import { copyDemo, course, lecture } from './helpers.ts';

const ID = '01-01-an-order';
const lessonOf = (dir: string) => JSON.parse(readFileSync(join(dir, 'lessons', `${ID}.json`), 'utf8'));

test('a film of the demo lesson, without narration: times estimated from the text', async () => {
    const { dir, env } = copyDemo();
    const film = await prepareDraft(course(env), ID);
    expect(Film.parse(JSON.parse(readFileSync(join(dir, 'drafts', ID, 'film.json'), 'utf8')))).toEqual(film);
    expect(film).toMatchObject({ id: ID, title: 'How an order is made', target: 'demo', fps: 30, narrated: false });
    expect(film.segments.length).toBe(6);
    for (const [index, segment] of film.segments.entries()) {
        expect(segment.start).toBe(index ? film.segments[index - 1].end : 0);
        expect(segment.voice).toBeGreaterThan(segment.start);
        expect(segment.end).toBeGreaterThan(segment.voice + segment.spoken);
    }
    expect(film.total).toBe(film.segments[5].end);
});

test('the rest of a segment is the time between the end of its voice and its own end: half a second, or what the lesson says', async () => {
    const { dir, env } = copyDemo();
    const usual = await prepareDraft(course(env), ID);
    const lesson = lessonOf(dir);
    lesson.segments[1].pause = 2;
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify(lesson));
    const rested = await prepareDraft(course(env), ID);
    const rest = ({ voice, spoken, end }: { voice: number; spoken: number; end: number }) => end - voice - spoken;
    expect(rest(usual.segments[1])).toBeCloseTo(0.5, 5);
    expect(rest(rested.segments[1])).toBeCloseTo(2, 5);
    expect(rested.total - usual.total).toBeCloseTo(1.5, 5);
});

test('a segment without a scene keeps the scene before it, and its caption is what is shown', async () => {
    const film = await prepareDraft(course(copyDemo().env), ID);
    expect(film.segments[3].scene).toEqual(film.segments[2].scene);
    expect(film.segments[3].captions.map((caption) => caption.text).join(' ')).toBe(
        '422 tells the caller that the request was understood, but cannot be carried out.',
    );
});

test('captions are pieces of at most 100 characters that share the spoken time', async () => {
    const { captions } = (await prepareDraft(course(copyDemo().env), ID)).segments[2];
    expect(captions.length).toBe(2);
    for (const caption of captions) expect(caption.text.length).toBeLessThanOrEqual(100);
    expect(captions[0].from).toBe(0);
    expect(captions[0].to).toBe(captions[1].from);
    expect(captions[1].to).toBe(1);
});

test('the code of a shown file is split into tokens by kind, line by line', async () => {
    const film = await prepareDraft(course(copyDemo().env), ID);
    const { lines } = film.code['src/orders/create.js'];
    expect(lines.length).toBe(13);
    expect(lines[6].map((token) => token.text).join('')).toBe('    if (cart.items.length === 0) {');
    expect(lines[6].find((token) => token.text.trim() === 'if')?.kind).toBe('keyword');
    expect(lines[6].find((token) => token.text === '0')?.kind).toBe('number');
    expect(lines[7].find((token) => token.text.includes('Cart is empty'))?.kind).toBe('string');
    expect(lines[4].find((token) => token.text === 'createOrder')?.kind).toBe('function');
});

test('a narration made from these texts gives the times; one made from other texts is not used', async () => {
    const { dir, env } = copyDemo();
    const says: string[] = lessonOf(dir).segments.map((segment: any) => segment.say);
    const timeline = (texts: string[]) => ({
        voice: 'am_michael',
        total: texts.length * 4,
        segments: texts.map((say, index) => ({
            start: index * 4,
            voice: index * 4 + 0.3,
            spoken: 3,
            end: index * 4 + 4,
            hash: narrationHash({ say }),
        })),
    });
    mkdirSync(join(dir, 'drafts', ID), { recursive: true });
    writeFileSync(join(dir, 'drafts', ID, 'timeline.json'), JSON.stringify(timeline(says)));
    writeFileSync(join(dir, 'drafts', ID, 'narration.wav'), '');
    const narrated = await prepareDraft(course(env), ID);
    expect(narrated).toMatchObject({ narrated: true, total: 24 });
    expect(narrated.segments[2]).toMatchObject({ start: 8, voice: 8.3, spoken: 3, end: 12 });
    writeFileSync(
        join(dir, 'drafts', ID, 'timeline.json'),
        JSON.stringify(timeline(['Another text altogether, spoken before the lesson changed.', ...says.slice(1)])),
    );
    expect((await prepareDraft(course(env), ID)).narrated).toBe(false);
});

test('a lesson with an error is not prepared and no film is written', async () => {
    const { dir, env } = copyDemo();
    const lesson = lessonOf(dir);
    lesson.segments[1].scene.file = '../course.json';
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify(lesson));
    await expect(prepareDraft(course(env), ID)).rejects.toThrow('segment 2: ../course.json is outside the target');
    expect(existsSync(join(dir, 'drafts', ID, 'film.json'))).toBe(false);
});

test('the command prepares the lessons it is given, goes on after one that fails, and exits 1', () => {
    const { dir, env } = copyDemo();
    const lesson = lessonOf(dir);
    writeFileSync(
        join(dir, 'lessons/00-01-bad.json'),
        JSON.stringify({ ...lesson, id: '00-01-bad', segments: [{ ...lesson.segments[1], say: 'short' }] }),
    );
    const { status, stdout, stderr } = lecture(env, 'prepare', '00-01-bad', ID);
    expect(stderr).toMatch(/^00-01-bad: segment 1: say: /);
    expect(stdout).toMatch(/^01-01-an-order {2}6 segments, \d+\.\d min.*, times estimated from the texts$/m);
    expect(status).toBe(1);
    expect(existsSync(join(dir, 'drafts', ID, 'film.json'))).toBe(true);
});

test('times without their sound are not a narration', async () => {
    const { dir, env } = copyDemo();
    const says: string[] = lessonOf(dir).segments.map((segment: any) => segment.say);
    mkdirSync(join(dir, 'drafts', ID), { recursive: true });
    const segments = says.map((say, index) => ({
        start: index * 4,
        voice: index * 4 + 0.3,
        spoken: 3,
        end: index * 4 + 4,
        hash: narrationHash({ say }),
    }));
    writeFileSync(
        join(dir, 'drafts', ID, 'timeline.json'),
        JSON.stringify({ voice: 'am_michael', total: 24, segments }),
    );
    expect((await prepareDraft(course(env), ID)).narrated).toBe(false);
});

test('a file may be named like anything, even like a part of every object', async () => {
    const { dir, target, env } = copyDemo();
    writeFileSync(join(target, 'constructor'), 'one\ntwo\n');
    const lesson = lessonOf(dir);
    lesson.segments[1].scene = { type: 'code', file: 'constructor', lines: [1, 2] };
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify(lesson));
    const { code } = await prepareDraft(course(env), ID);
    expect(Object.hasOwn(code, 'constructor') && code['constructor' as string].lines.length).toBe(2);
});

test('a film holds only the lines its scenes draw: what stands elsewhere in a shown file stays in the target', async () => {
    const { dir, target, env } = copyDemo();
    // Made up, in the shape of the real thing, and far from every line a scene lights.
    const token = `ghp_${'a1B2'.repeat(9)}`;
    const file = join(target, 'src/orders/create.js');
    const more = Array.from({ length: 30 }, (_, index) =>
        index === 26 ? `const key = '${token}';` : `const filler${index} = ${index};`,
    );
    writeFileSync(file, `${readFileSync(file, 'utf8')}${more.join('\n')}\n`);
    const lesson = lessonOf(dir);
    // A panel alone shows a window of lines around the lit ones; each panel of a pair shows its own lines and no more.
    lesson.segments[4].scene = {
        type: 'pair',
        left: { file: 'src/orders/create.js', lines: [30, 31] },
        right: { file: 'src/payments.js', lines: [1, 2] },
        links: [{ from: 30, to: 1, label: 'far apart' }],
    };
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify(lesson));
    const film = await prepareDraft(course(env), ID);
    expect(readFileSync(join(dir, 'drafts', ID, 'film.json'), 'utf8')).not.toContain(token);
    const { lines } = film.code['src/orders/create.js'];
    const text = (line: number) => lines[line - 1].map((piece) => piece.text).join('');
    // Every line keeps its number, so the panel knows how long the file is and where its window lies.
    expect(lines.length).toBe(43);
    expect([text(1), text(15), text(30), text(31)]).toEqual([
        "import { carts } from '../carts.js';",
        'const filler1 = 1;',
        'const filler16 = 16;',
        'const filler17 = 17;',
    ]);
    expect([lines[15], lines[28], lines[31], lines[39]]).toEqual([[], [], [], []]);
    expect(film.code['src/payments.js'].lines.map((line) => line.length > 0)).toEqual([
        true,
        true,
        false,
        false,
        false,
        false,
        false,
    ]);
});

test('a line has the colours of the whole file: what is above it counts, though only the lines to the last drawn one are read', async () => {
    const { dir, target, env } = copyDemo();
    const text = ['/*', 'const inside = 1;', '*/', 'const after = 2;', ...Array(40).fill('more();')].join('\n');
    writeFileSync(join(target, 'src/long.js'), text);
    const file = join(dir, `lessons/${ID}.json`);
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    lesson.segments = [
        {
            say: 'This line lies inside a comment, and is drawn as one.',
            scene: { type: 'code', file: 'src/long.js', lines: [2, 2] },
        },
        {
            say: 'This one comes after it, and is code like any other.',
            scene: { type: 'code', file: 'src/long.js', lines: [4, 4] },
        },
    ];
    writeFileSync(file, JSON.stringify(lesson));
    const { lines } = (await prepareDraft(course(env), ID)).code['src/long.js'];
    expect(lines).toHaveLength(44);
    expect(lines[1]).toEqual([{ text: 'const inside = 1;', kind: 'comment' }]);
    expect(lines[3][0]).toEqual({ text: 'const', kind: 'keyword' });
    expect(lines[43]).toEqual([]);
});
