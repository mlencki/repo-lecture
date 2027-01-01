import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { buildLesson as publishSpoken } from '../engine/server/lesson/build.ts';
import { checkLesson } from '../engine/server/lesson/check.ts';
import { narrationHash } from '../engine/server/lesson/narration.ts';
import { prepareDraft } from '../engine/server/lesson/prepare.ts';
import { speakLesson } from '../engine/server/lesson/voice.ts';
import { Film } from '../engine/shared/lesson/film.ts';
import { copyDemo, course, type Env, lecture, ROOT, scratch, served } from './helpers.ts';

const ID = '01-01-an-order';
const MODEL = join(process.env.LECTURE_MODELS ?? '/models', 'kokoro-v1.0.onnx');
/** Speaks the lesson from the command line, with the settings of this container: where the model is, and Python. */
const build = (env: Env) => lecture({ ...process.env, ...env }, 'build', ID);
const lessonOf = (dir: string) => JSON.parse(readFileSync(join(dir, 'lessons', `${ID}.json`), 'utf8'));

test('a lesson whose id is not the name of its file is not spoken, and nothing is written', async () => {
    const { dir, env } = copyDemo();
    writeFileSync(join(dir, 'lessons/01-02-copy.json'), JSON.stringify(lessonOf(dir)));
    await expect(speakLesson(course(env), '01-02-copy')).rejects.toThrow(
        'id: "01-01-an-order" is not the name of the file',
    );
    expect(existsSync(join(dir, 'drafts'))).toBe(false);
});

test('check says when the narration was made from other texts', () => {
    const { dir, env } = copyDemo();
    const says: string[] = lessonOf(dir).segments.map((segment: any) => segment.say);
    const timeline = (texts: string[]) => ({
        voice: 'am_michael',
        total: 6,
        segments: texts.map((say) => ({ start: 0, voice: 0, spoken: 1, end: 1, hash: narrationHash({ say }) })),
    });
    mkdirSync(join(dir, 'drafts', ID), { recursive: true });
    writeFileSync(join(dir, 'drafts', ID, 'narration.wav'), '');
    writeFileSync(join(dir, 'drafts', ID, 'timeline.json'), JSON.stringify(timeline(says)));
    expect(checkLesson(course(env), ID).warnings).toEqual([]);
    writeFileSync(
        join(dir, 'drafts', ID, 'timeline.json'),
        JSON.stringify(timeline(['Something else was said here before.', ...says.slice(1)])),
    );
    expect(checkLesson(course(env), ID).warnings).toEqual([
        `the narration was made from other texts or rests, or by another voice: lecture build ${ID} speaks it again`,
    ]);
});

test('a narration belongs to its lesson only with as many segments, the same rests and the voice the lesson names', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const lesson = lessonOf(dir);
    const says: string[] = lesson.segments.map((segment: any) => segment.say);
    // A narration as it was written before the rest was marked: the mark of a text is the start of its sha256.
    const narrated = (texts: string[]) => {
        const segments = texts.map((say) => ({
            start: 0,
            voice: 0,
            spoken: 1,
            end: 1,
            hash: createHash('sha256').update(say).digest('hex').slice(0, 16),
        }));
        mkdirSync(join(dir, 'drafts', ID), { recursive: true });
        writeFileSync(join(dir, 'drafts', ID, 'narration.wav'), '');
        writeFileSync(
            join(dir, 'drafts', ID, 'timeline.json'),
            JSON.stringify({ voice: 'am_michael', total: 6, segments }),
        );
    };
    const written = (change: (lesson: any) => void) => {
        const changed = structuredClone(lesson);
        change(changed);
        writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify(changed));
    };
    const stale = [
        `the narration was made from other texts or rests, or by another voice: lecture build ${ID} speaks it again`,
    ];
    const belongs = async () => {
        const { narrated: used } = await prepareDraft(c, ID);
        expect(checkLesson(c, ID).warnings).toEqual(used ? [] : stale);
        return used;
    };
    narrated(says);
    expect(await belongs()).toBe(true);
    narrated([...says, 'One sentence more than the lesson has.']);
    expect(await belongs()).toBe(false);
    narrated(says.slice(0, -1));
    expect(await belongs()).toBe(false);
    narrated(says);
    written((changed) => (changed.segments[2].pause = 2));
    expect(await belongs()).toBe(false);
    // The usual rest, written out, is the rest the narration has.
    written((changed) => (changed.segments[2].pause = 0.5));
    expect(await belongs()).toBe(true);
    written((changed) => (changed.voice = 'af_heart'));
    expect(await belongs()).toBe(false);
    written((changed) => (changed.voice = 'am_michael'));
    expect(await belongs()).toBe(true);
});

/** A speaker that speaks nothing: it keeps the job it was given beside the sound, writes a sound, and prints these times. */
const speaker = (printed: string) => [
    'node',
    '-e',
    `const fs = require('node:fs');
    const job = JSON.parse(fs.readFileSync(0, 'utf8'));
    fs.writeFileSync(job.out, 'a sound');
    fs.writeFileSync(job.cache + '.job', JSON.stringify(job));
    const segments = job.texts.map((text, index) => ({ start: index, voice: index + job.lead, spoken: 0.1, end: index + 1 }));
    console.log(${printed});`,
];
const TIMES = 'JSON.stringify({ total: job.texts.length, segments })';

test('the speaker is given the texts, the rests and the voice of the lesson, and what it made is the narration', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const lesson = lessonOf(dir);
    lesson.segments[1].pause = 2;
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify(lesson));
    const job = () => JSON.parse(readFileSync(join(dir, 'build/voice-cache.job'), 'utf8'));
    expect((await speakLesson(c, ID, { speaker: speaker(TIMES) })).voice).toBe('am_michael');
    expect(job()).toMatchObject({
        voice: 'am_michael',
        lead: 0.3,
        texts: lesson.segments.map((segment: any) => segment.say),
        pauses: [0.5, 2, 0.5, 0.5, 0.5, 0.5],
    });
    expect(readdirSync(join(dir, 'drafts', ID)).sort()).toEqual(['narration.wav', 'timeline.json']);
    expect(await prepareDraft(c, ID)).toMatchObject({ narrated: true, total: 6 });
    // The voice given with the command is for a lesson that names none.
    expect((await speakLesson(c, ID, { voice: 'af_heart', speaker: speaker(TIMES) })).voice).toBe('af_heart');
    expect(job().voice).toBe('af_heart');
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify({ ...lesson, voice: 'bf_emma' }));
    expect((await speakLesson(c, ID, { voice: 'af_heart', speaker: speaker(TIMES) })).voice).toBe('bf_emma');
    expect((await prepareDraft(c, ID)).narrated).toBe(true);
});

test('a speaker that was stopped or printed no times is an error of one line, and its sound does not take the place of the narration', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    await speakLesson(c, ID, { speaker: speaker(TIMES) });
    const made = () =>
        readdirSync(join(dir, 'drafts', ID)).map((name) => [name, statSync(join(dir, 'drafts', ID, name)).mtimeMs]);
    const before = made();
    await expect(
        speakLesson(c, ID, { speaker: ['node', '-e', 'process.kill(process.pid, "SIGKILL")'] }),
    ).rejects.toThrow(/^the voice failed: it was stopped by SIGKILL$/);
    await expect(speakLesson(c, ID, { speaker: ['node', '-e', 'process.exit(3)'] })).rejects.toThrow(
        /^the voice failed: it ended with status 3$/,
    );
    await expect(speakLesson(c, ID, { speaker: ['no-such-speaker'] })).rejects.toThrow(
        /^the voice failed: spawn no-such-speaker ENOENT$/,
    );
    await expect(
        speakLesson(c, ID, { speaker: speaker('JSON.stringify({ total: 6, segments: [] })') }),
    ).rejects.toThrow(/^the voice failed: [^\n]+$/);
    await expect(speakLesson(c, ID, { speaker: speaker('"no times"') })).rejects.toThrow(/^the voice failed: [^\n]+$/);
    expect(made()).toEqual(before);
});

/** What was published of the lesson: each version with its title and whether it is spoken. */
const given = (dir: string) =>
    (existsSync(join(dir, 'versions', ID)) ? readdirSync(join(dir, 'versions', ID)).sort() : []).map((version) => {
        const { title, narrated } = JSON.parse(readFileSync(join(dir, 'versions', ID, version, 'film.json'), 'utf8'));
        return { title, narrated, sound: existsSync(join(dir, 'versions', ID, version, 'narration.wav')) };
    });
/** The speaker above, which first runs these lines: what happens while a lesson is being spoken. */
const meanwhile = (lines: string) => {
    const [node, flag, speaks] = speaker(TIMES);
    return [node, flag, `${lines}\n${speaks.replace('const fs =', 'var fs =')}`];
};

test('a lesson changed while it is being spoken is published as it was spoken', async () => {
    const { dir, env } = copyDemo();
    const { title, ...lesson } = lessonOf(dir);
    const changed = {
        ...lesson,
        title: 'Changed',
        segments: lesson.segments.map((segment: any) => ({ ...segment, say: `Now ${segment.say}` })),
    };
    const write = `require('node:fs').writeFileSync(${JSON.stringify(join(dir, 'lessons', `${ID}.json`))}, ${JSON.stringify(JSON.stringify(changed))});`;
    await publishSpoken(course(env), ID, { speaker: meanwhile(write) });
    expect(given(dir)).toEqual([{ title, narrated: true, sound: true }]);
    expect(lessonOf(dir).title).toBe('Changed');
});

test('a lesson whose voice no longer fits its texts is not published unless it was asked for without one', async () => {
    const { dir, env } = copyDemo();
    const spoken = JSON.stringify({ name: 'demo', spoken: { order: 'or-der', the: 'thee' } });
    const write = `require('node:fs').writeFileSync(${JSON.stringify(join(dir, 'course.json'))}, ${JSON.stringify(spoken)});`;
    await expect(publishSpoken(course(env), ID, { speaker: meanwhile(write) })).rejects.toThrow('build it again');
    expect(given(dir)).toEqual([]);
    await publishSpoken(course(env), ID, { silent: true });
    expect(given(dir)).toMatchObject([{ narrated: false }]);
});

test('a long recording says again and again that it is being made, and is not published for whom it no longer is', async () => {
    const { dir, env } = copyDemo();
    const long = meanwhile('Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400);');
    let signs = 0;
    const keepAlive = () => {
        signs++;
        if (signs > 3) throw new Error('this request is no longer yours');
    };
    await expect(publishSpoken(course(env), ID, { speaker: long, keepAlive, keepAliveEveryMs: 50 })).rejects.toThrow(
        'this request is no longer yours',
    );
    expect(signs).toBeGreaterThan(4);
    expect(given(dir)).toEqual([]);
});

test('a lesson is built by one command at a time; the next one is told, and the first ends as it would have', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const first = publishSpoken(c, ID, {
        speaker: meanwhile('Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);'),
    });
    await expect(publishSpoken(c, ID, { speaker: speaker(TIMES) })).rejects.toThrow(
        'is being built by another command',
    );
    await first;
    expect(given(dir)).toMatchObject([{ narrated: true, sound: true }]);
    await publishSpoken(c, ID, { speaker: speaker(TIMES) });
});

/** A speaker that has written its sound and prints its times only once the gate is opened. */
function gated(dir: string) {
    const gate = join(dir, 'gate');
    const [node, flag, speaks] = speaker(TIMES);
    const waits = `while (!fs.existsSync(${JSON.stringify(gate)})) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);\n    console.log(`;
    return { speaker: [node, flag, speaks.replace('console.log(', waits)], open: () => writeFileSync(gate, '') };
}
const sleep = (time: number) => new Promise((done) => setTimeout(done, time));
const unfinished = (dir: string) => readdirSync(join(dir, 'drafts', ID)).filter((name) => name.endsWith('.new'));
const until = async (there: () => boolean) => {
    while (!there()) await sleep(20);
};

test('a build that gives signs of life is not taken over, however long it speaks', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const { speaker: slow, open } = gated(dir);
    const signs = { everyMs: 50, killedAfterMs: 1500 };
    const first = publishSpoken(c, ID, { speaker: slow, signsOfLife: signs });
    await sleep(2500);
    await expect(publishSpoken(c, ID, { speaker: speaker(TIMES), signsOfLife: signs })).rejects.toThrow(
        'is being built by another command',
    );
    open();
    expect((await first).version).toBe(1);
});

test('a build that gave no sign is taken over, and publishes nothing when it comes back', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const { speaker: slow, open } = gated(dir);
    const first = publishSpoken(c, ID, { speaker: slow, signsOfLife: { everyMs: 60_000, killedAfterMs: 60_000 } });
    const came = expect(first).rejects.toThrow('was taken over by another command');
    await until(() => existsSync(join(dir, 'drafts', ID)) && unfinished(dir).length > 0);
    await sleep(400);
    const lesson = lessonOf(dir);
    writeFileSync(join(dir, 'lessons', `${ID}.json`), JSON.stringify({ ...lesson, title: 'The second' }));
    await publishSpoken(c, ID, { speaker: speaker(TIMES), signsOfLife: { everyMs: 60_000, killedAfterMs: 300 } });
    const sound = () => statSync(join(dir, 'drafts', ID, 'narration.wav')).mtimeMs;
    const second = sound();
    open();
    await came;
    expect(sound()).toBe(second);
    expect(given(dir)).toMatchObject([{ title: 'The second', narrated: true }]);
});

test('a build that was killed holds its lesson for a while and no longer, and what it left unfinished is removed', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const { speaker: slow, open } = gated(dir);
    const work = `import { chooseCourse, openInstallation } from '${ROOT}/engine/server/course/installation.ts';
        import { buildLesson } from '${ROOT}/engine/server/lesson/build.ts';
        await buildLesson(chooseCourse(openInstallation()), '${ID}', { speaker: ${JSON.stringify(slow)} });`;
    const killed = spawn('node', ['--input-type=module', '-e', work], {
        env: { ...process.env, ...env },
        stdio: 'ignore',
    });
    await until(() => existsSync(join(dir, 'drafts', ID)) && unfinished(dir).length > 0);
    const gone = new Promise((done) => killed.on('close', done));
    killed.kill('SIGKILL');
    await gone;
    await expect(publishSpoken(c, ID, { speaker: speaker(TIMES) })).rejects.toThrow(
        'is being built by another command',
    );
    await sleep(600);
    await publishSpoken(c, ID, { speaker: speaker(TIMES), signsOfLife: { everyMs: 100, killedAfterMs: 500 } });
    expect(given(dir)).toMatchObject([{ narrated: true, sound: true }]);
    expect(unfinished(dir)).toEqual([]);
    open();
}, 30_000);

/** The voice of the tool with a model that says nothing and writes down what it was asked to say, and in which language. */
function pretended() {
    const made = scratch('pretended');
    const [asked, models] = [join(made, 'asked'), join(made, 'models')];
    mkdirSync(models);
    for (const name of ['kokoro-v1.0.onnx', 'voices-v1.0.bin']) writeFileSync(join(models, name), '');
    writeFileSync(asked, '');
    writeFileSync(
        join(made, 'kokoro_onnx.py'),
        `import numpy
class Kokoro:
    def __init__(self, *files): pass
    def get_voices(self): return ["am_michael", "bf_emma"]
    def create(self, text, voice, speed, lang):
        open(${JSON.stringify(asked)}, "a").write(lang + "\\n")
        return numpy.zeros(240, dtype="float32"), 24000
`,
    );
    const script = join(made, 'voice.py');
    cpSync(join(ROOT, 'engine/voice/voice.py'), script);
    return {
        script,
        speaker: ['env', `PYTHONPATH=${made}`, `LECTURE_MODELS=${models}`, 'python3', script],
        /** The languages asked for since the last look. */
        asked: () => {
            const all = readFileSync(asked, 'utf8').split('\n').filter(Boolean);
            writeFileSync(asked, '');
            return all;
        },
    };
}

test('a British voice speaks British, and what another model spoke is spoken again', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    const { script, speaker, asked } = pretended();
    const count = lessonOf(dir).segments.length;
    await speakLesson(c, ID, { speaker });
    expect(asked()).toEqual(Array(count).fill('en-us'));
    await speakLesson(c, ID, { speaker });
    expect(asked()).toEqual([]);
    await speakLesson(c, ID, { speaker, voice: 'bf_emma' });
    expect(asked()).toEqual(Array(count).fill('en-gb'));
    writeFileSync(
        script,
        readFileSync(script, 'utf8').replace(/("kokoro-v1\.0\.onnx": ")[0-9a-f]{64}/, `$1${'0'.repeat(64)}`),
    );
    await speakLesson(c, ID, { speaker });
    expect(asked()).toHaveLength(count);
});

test('what was spoken before the model was part of the name is not spoken again', async () => {
    const { dir, env } = copyDemo();
    const { speaker, asked } = pretended();
    await speakLesson(course(env), ID, { speaker });
    asked();
    const names = lessonOf(dir).segments.map(
        ({ say }: any) => `${createHash('sha256').update(`am_michael|1|${say}`).digest('hex').slice(0, 32)}.wav`,
    );
    expect(readdirSync(join(dir, 'build/voice-cache')).sort()).toEqual(names.sort());
});

test('a model that is not the one the tool was made with is not kept', async () => {
    const { dir, env } = copyDemo();
    const models = scratch('models');
    const source = scratch('source');
    for (const name of ['kokoro-v1.0.onnx', 'voices-v1.0.bin']) writeFileSync(join(source, name), 'not the model');
    const built = build({ ...env, LECTURE_MODELS: models, LECTURE_MODEL_SOURCE: `file://${source}/` });
    expect(built.status).toBe(1);
    expect(built.stderr).toMatch(/kokoro-v1\.0\.onnx is not the file this tool was made with/);
    expect(readdirSync(models)).toEqual([]);
    expect(existsSync(join(dir, 'drafts', ID, 'timeline.json'))).toBe(false);
});

describe.skipIf(!existsSync(MODEL))('with the voice model', () => {
    let dir: string;
    let env: Env;
    beforeAll(() => {
        ({ dir, env } = copyDemo('demo', afterAll));
        const built = build(env);
        expect(built.stderr).toBe('');
        expect(built.status).toBe(0);
    }, 300_000);

    test('build speaks the lesson and the film takes its times from the sound', () => {
        const film = Film.parse(JSON.parse(readFileSync(join(dir, 'versions', ID, '1', 'film.json'), 'utf8')));
        expect(film.narrated).toBe(true);
        // 16-bit mono at 24 kHz after a header of 44 bytes.
        const seconds = (statSync(join(dir, 'versions', ID, '1', 'narration.wav')).size - 44) / 48000;
        expect(Math.abs(film.total - seconds)).toBeLessThan(0.05);
        expect(film.segments[1].voice - film.segments[1].start).toBeCloseTo(0.3, 2);
        expect(film.segments[0].spoken).toBeGreaterThan(3);
        expect(checkLesson(course(env), ID)).toEqual({ errors: [], warnings: [] });
    });

    test('a second run speaks nothing again', () => {
        const cache = join(dir, 'build/voice-cache');
        const times = () => readdirSync(cache).map((name) => [name, statSync(join(cache, name)).mtimeMs]);
        const before = times();
        expect(before.length).toBe(6);
        expect(build(env).status).toBe(0);
        expect(times()).toEqual(before);
    });

    test('the page plays the narration and the stage follows it', async () => {
        const { port } = await served({}, env);
        const browser = await chromium.launch({ chromiumSandbox: false });
        try {
            const page = await browser.newPage();
            await page.goto(`http://127.0.0.1:${port}/#${ID}`);
            await page.waitForFunction(() => window.__film !== undefined);
            expect(await page.getByText('This lesson has no voice').count()).toBe(0);
            await page.getByRole('button', { name: 'Play' }).click();
            // The first sound of a browser may take a moment to start; what matters is that the stage then follows it.
            await page.waitForFunction(
                () => Number(document.querySelector<HTMLInputElement>('input[type=range]')?.value) > 0.8,
            );
            expect(await page.evaluate(() => document.querySelector('audio')?.paused)).toBe(false);
            await page.getByRole('button', { name: 'Pause' }).click();
            expect(await page.evaluate(() => document.querySelector('audio')?.paused)).toBe(true);
            // At the end of the narration the player stops by itself and offers to play again.
            const position = page.getByLabel('Position');
            const end = Number(await position.getAttribute('max'));
            await position.fill(String(end - 0.6));
            await page.getByRole('button', { name: 'Play' }).click();
            // It plays first: the button that offers to play was there before the press too, and alone says nothing.
            await page.getByRole('button', { name: 'Pause' }).waitFor();
            await page.getByRole('button', { name: 'Play' }).waitFor();
            expect(Number(await position.inputValue())).toBeCloseTo(end, 1);
        } finally {
            await browser.close();
        }
    });
});
