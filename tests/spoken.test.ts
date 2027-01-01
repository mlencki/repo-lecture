// The voice says the words of code as a person would: a list of respellings stands between `say` and the speaker.
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkLesson } from '../engine/server/lesson/check.ts';
import { prepareDraft } from '../engine/server/lesson/prepare.ts';
import { createSpeech } from '../engine/server/lesson/spoken.ts';
import { speakLesson } from '../engine/server/lesson/voice.ts';
import { copyDemo, course, lecture, ROOT, scratch } from './helpers.ts';

const ID = '01-01-an-order';
const lessonOf = (dir: string) => JSON.parse(readFileSync(join(dir, 'lessons', `${ID}.json`), 'utf8'));
/** A copy of the demo whose course file and lesson were changed. */
function demoWith(change: (lesson: any) => void, settings: object = {}) {
    const demo = copyDemo();
    writeFileSync(join(demo.dir, 'course.json'), JSON.stringify({ name: 'demo', ...settings }));
    const lesson = lessonOf(demo.dir);
    change(lesson);
    writeFileSync(join(demo.dir, 'lessons', `${ID}.json`), JSON.stringify(lesson));
    return { ...demo, c: course(demo.env) };
}
const spoken = (say: string, pairs?: Record<string, string>) =>
    createSpeech(demoWith(() => {}, pairs ? { spoken: pairs } : {}).c).toSpoken(say);

test('the list that comes with the tool holds the pairs the owner heard and accepted', () => {
    const lines = readFileSync(join(ROOT, 'engine/voice/respellings.txt'), 'utf8')
        .split('\n')
        .filter((line) => line && !line.startsWith('#'));
    expect(lines.length).toBe(83);
    for (const line of lines) expect(line).toMatch(/^\S+(?: \S+)* {2,}\S/);
    expect(spoken('The CLI reads I/O with kubectl on K8s, and CI/CD runs Vitest.')).toBe(
        'The C L I reads I O with kube control on kubernetes, and C I, C D runs vee-test.',
    );
});

test('only a whole term is respelled, in its own case', () => {
    expect(spoken('A CIRCLE, a ci run, CIs and DIY are not CI.')).toBe('A CIRCLE, a ci run, CIs and DIY are not C I.');
    expect(spoken('The IDE, (CLI) and "EOF".')).toBe('The I D E, (C L I) and "end of file".');
    expect(spoken('A niche case in a Niche.')).toBe('A neesh case in a Niche.');
    expect(spoken('Call isNaN, not thisNaN and not isNaNs.')).toBe('Call is nan, not thisNaN and not isNaNs.');
    expect(spoken('Read __dirname, not my__dirname.')).toBe('Read dir name, not my__dirname.');
});

test('a longer term wins over a shorter one inside it', () => {
    expect(spoken('CI/CD is more than CI.')).toBe('C I, C D is more than C I.');
    expect(spoken('ASP.NET runs on .NET here.')).toBe('A S P dot net runs on dot net here.');
    expect(spoken('TypeORM is an ORM.')).toBe('type O R M is an O R M.');
    expect(spoken('Use !== and then => here.')).toBe('Use not equal equal and then arrow here.');
});

test('a sign that touches its neighbours is spoken as a word of its own', () => {
    expect(spoken('Write a=>b, then call create().')).toBe('Write a arrow b, then call create parentheses.');
    expect(spoken('Put `CLI` and `name` in it, then [], {}.')).toBe(
        'Put backtick C L I backtick and backtick name backtick in it, then empty brackets, empty braces.',
    );
    expect(spoken('A path like std::fs and the flag --force.')).toBe(
        'A path like std double colon fs and the flag double dash force.',
    );
    expect(spoken('A \\n ends the line, a \\name does not.')).toBe('A new line ends the line, a \\name does not.');
});

test("a course adds pairs for the names of its target, and they win over the tool's", () => {
    const pairs = { Conduit: 'con-do-it', CLI: 'command line', 'a.b': 'a dot b' };
    expect(spoken('Conduit has a CLI, an IDE and a.b, not axb.', pairs)).toBe(
        'con-do-it has a command line, an I D E and a dot b, not axb.',
    );
    expect(spoken('Conduit has a CLI.')).toBe('Conduit has a C L I.');
    const refused = lecture(demoWith(() => {}, { spoken: { Conduit: '' } }).env, 'check');
    expect(refused.stdout).toMatch(/course\.json: spoken\.Conduit: /);
});

/** A speaker that speaks nothing: it keeps the job it was given beside the cache and prints times. */
const SPEAKER = [
    'node',
    '-e',
    `const fs = require('node:fs');
    const job = JSON.parse(fs.readFileSync(0, 'utf8'));
    fs.writeFileSync(job.out, 'a sound');
    fs.writeFileSync(job.cache + '.job', JSON.stringify(job));
    const segments = job.texts.map((text, index) => ({ start: index, voice: index + job.lead, spoken: 0.1, end: index + 1 }));
    console.log(JSON.stringify({ total: job.texts.length, segments }));`,
];
const STALE = [
    `the narration was made from other texts or rests, or by another voice: lecture build ${ID} speaks it again`,
];

test('the speaker is given the spoken form, the caption keeps the written one, and a changed pair makes the narration stale', async () => {
    const say = 'The handler is called from the CLI of Conduit when an order comes in.';
    const { dir, c } = demoWith((lesson) => (lesson.segments[1].say = say));
    const texts = () => JSON.parse(readFileSync(join(dir, 'build/voice-cache.job'), 'utf8')).texts;
    const settings = (value: object) =>
        writeFileSync(join(dir, 'course.json'), JSON.stringify({ name: 'demo', ...value }));
    const untouched = lessonOf(dir).segments.map((segment: any) => segment.say);

    await speakLesson(c, ID, { speaker: SPEAKER });
    expect(texts()).toEqual([
        untouched[0],
        'The handler is called from the C L I of Conduit when an order comes in.',
        ...untouched.slice(2),
    ]);
    const film = await prepareDraft(c, ID);
    expect(film.narrated).toBe(true);
    expect(film.segments[1].captions.map((caption) => caption.text).join(' ')).toBe(say);
    expect(checkLesson(c, ID).warnings).toEqual([]);

    // A pair for a word no segment says changes nothing; one for a word a segment says makes the narration another's.
    settings({ spoken: { Zod: 'zod' } });
    expect(checkLesson(c, ID).warnings).toEqual([]);
    expect((await prepareDraft(c, ID)).narrated).toBe(true);
    settings({ spoken: { Conduit: 'con-do-it' } });
    expect(checkLesson(c, ID).warnings).toEqual(STALE);
    expect((await prepareDraft(c, ID)).narrated).toBe(false);
    await speakLesson(c, ID, { speaker: SPEAKER });
    expect(texts()[1]).toBe('The handler is called from the C L I of con-do-it when an order comes in.');
    expect(texts()[0]).toBe(untouched[0]);
    expect(checkLesson(c, ID).warnings).toEqual([]);
});

const warningsOf = (say: string, settings: object = {}) =>
    checkLesson(demoWith((lesson) => (lesson.segments[1].say = say), settings).c, ID).warnings;
const sign = (found: string) =>
    `segment 2: say contains "${found}"; write it as it is spoken and put the written form in "show"`;
const unheard = (found: string) =>
    `segment 2: the voice may misread ${found}; write it as it is spoken, or give it a spoken form in "spoken" of course.json`;

test('check warns about a sign no pair covers, and not about one that a pair covers', () => {
    expect(warningsOf('The handler returns a => b, calls create() and reads the CI/CD flag --force.')).toEqual([]);
    expect(warningsOf('The handler compares a == b and then goes on with the order.')).toEqual([sign('=')]);
    expect(warningsOf('The handler reads user_id and then goes on with the order.')).toEqual([sign('_')]);
    expect(
        warningsOf('The handler reads user_id and then goes on with the order.', { spoken: { user_id: 'user id' } }),
    ).toEqual([]);
    // A sign whose pair was taken away is one the voice cannot say.
    for (const found of ['--', '::', '??', '?.', '...', '^', '`'])
        expect(
            warningsOf(`The handler writes ${found} and then goes on with the order.`, { spoken: { [found]: found } }),
        ).toEqual([sign(found)]);
});

test('check warns once about an abbreviation or a name with digits that the voice was not heard to say', () => {
    expect(
        warningsOf('The API answers with JSON over HTTPS, and GitHub runs PostgreSQL, OAuth2 and an S3 bucket.'),
    ).toEqual([]);
    expect(
        warningsOf(
            'The APIs and URLs of createOrder, getUserById and WikiRecap are plain names, the 2nd and the 31st.',
        ),
    ).toEqual([]);
    expect(warningsOf('The CLI on EC2 uses TypeORM, K8s and IPv4, all of which have a pair.')).toEqual([]);
    expect(warningsOf('The handler runs on GKE with an RTX4090, and XYZs follow.')).toEqual([
        unheard('"GKE", "RTX4090", "XYZs"'),
    ]);
    expect(warningsOf('The handler asks the IDEs and the FooORM for an order.')).toEqual([unheard('"IDEs", "FooORM"')]);
    expect(
        warningsOf('The handler runs on GKE with the FooORM.', { spoken: { GKE: 'G K E', FooORM: 'FooORM' } }),
    ).toEqual([]);
    const { c } = demoWith((lesson) => {
        lesson.segments[1].say = 'The handler runs on GKE when an order comes in.';
        lesson.segments[2].say = 'And GKE is named again here, with the ZQX beside it this time.';
    });
    expect(checkLesson(c, ID).warnings).toEqual([unheard('"GKE"'), unheard('"ZQX"').replace('segment 2', 'segment 3')]);
});

/** A model in place of Kokoro, which says on stderr what it speaks and fails as that does: on a text without a sound, and otherwise. */
const FAKE = `import sys
import numpy as np
class Kokoro:
    def __init__(self, *files): pass
    def get_voices(self): return ["af_heart", "am_michael"]
    def create(self, text, **how):
        print("spoke " + text, file=sys.stderr)
        if "broken" in text:
            raise ValueError("the model is broken")
        if not any(letter.isalnum() for letter in text):
            return np.concatenate([]), 24000
        return np.zeros(2400 * len(text.split()), dtype="float32"), 48000 if "fast" in text else 24000
`;

/** The voice with that model: what it printed for some texts, and where it wrote the sound. */
function speaker() {
    const [fake, models, out] = ['fake', 'models', 'out'].map((name) => scratch(name));
    writeFileSync(join(fake, 'kokoro_onnx.py'), FAKE);
    for (const name of ['kokoro-v1.0.onnx', 'voices-v1.0.bin']) writeFileSync(join(models, name), '');
    const sound = join(out, 'n.wav');
    const speak = (texts: string[], voice = 'am_michael') =>
        spawnSync('python3', [join(ROOT, 'engine/voice/voice.py')], {
            input: JSON.stringify({
                voice,
                speed: 1,
                lead: 0.3,
                texts,
                pauses: texts.map(() => 0.5),
                cache: join(out, 'cache'),
                out: sound,
            }),
            env: { ...process.env, PYTHONPATH: fake, LECTURE_MODELS: models },
            encoding: 'utf8',
        });
    return { speak, sound };
}

test('a text the model makes no sound of ends the voice with one line that names the segment', () => {
    const { speak } = speaker();
    const silent = speak(['One sentence.', '-> || ^']);
    expect(silent.status).toBe(1);
    expect(silent.stderr).toBe(
        'spoke One sentence.\nspoke -> || ^\nsegment 2: the voice has no sound for "-> || ^": write it as it is spoken\n',
    );
    expect(silent.stdout).toBe('');
});

test('the voice prints the times of the sound it wrote, and a sentence spoken once is not spoken again', () => {
    const { speak, sound } = speaker();
    const first = speak(['Two words.', 'One.']);
    expect(first).toMatchObject({ status: 0, stderr: 'spoke Two words.\nspoke One.\n' });
    expect(JSON.parse(first.stdout)).toEqual({
        total: 1.9,
        segments: [
            { start: 0, voice: 0.3, spoken: 0.2, end: 1 },
            { start: 1, voice: 1.3, spoken: 0.1, end: 1.9 },
        ],
    });
    // 16-bit mono at 24 kHz after a header of 44 bytes.
    expect(statSync(sound).size).toBe(44 + 1.9 * 48000);
    const second = speak(['One.', 'Two words.', 'Three.']);
    expect(second).toMatchObject({ status: 0, stderr: 'spoke Three.\n' });
});

test('what else goes wrong in the voice is said as what it is: no such voice, another rate, a fault of the model', () => {
    const { speak } = speaker();
    expect(speak(['One.'], 'am_nobody')).toMatchObject({
        status: 1,
        stdout: '',
        stderr: 'there is no voice am_nobody: there are af_heart, am_michael\n',
    });
    expect(speak(['A fast one.']).stderr).toMatch(/\nthe voice speaks at 48000 Hz, and 24000 was expected\n$/);
    expect(speak(['A broken one.']).stderr).toMatch(/ValueError: the model is broken\n$/);
});
