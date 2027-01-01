import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { KINDS } from '../engine/scenes/schemas.ts';
import { addRequest } from '../engine/server/course/queue/add.ts';
import { claimNextRequest, closeRequest } from '../engine/server/course/queue/work.ts';
import { buildLesson } from '../engine/server/lesson/build.ts';
import { buildRequestedLesson } from '../engine/server/lesson/build-requested.ts';
import { isReviewed, prepareReview } from '../engine/server/lesson/review.ts';
import type { Fault } from '../engine/shared/lesson/verdicts.ts';
import { agentOf, answered, copyDemo, course, lecture, ROOT, textForReader } from './helpers.ts';

const ID = '01-01-an-order';
const FAULT: Fault = {
    n: 3,
    place: 'say',
    quote: 'An empty cart gets an error',
    wrong: 'It also stops a cart that is not there.',
    file: 'src/orders/create.js',
    lines: [7, 9],
    severity: 'medium',
    correction: 'An empty or missing cart gets an error',
};

function demo() {
    const { dir, target, env } = copyDemo();
    const c = course(env);
    const change = (index: number, words: object) => {
        const file = c.lessonFile(ID);
        const lesson = JSON.parse(readFileSync(file, 'utf8'));
        Object.assign(lesson.segments[index - 1], words);
        writeFileSync(file, JSON.stringify(lesson));
    };
    const passed = () => isReviewed(c, ID, readFileSync(c.lessonFile(ID), 'utf8'));
    return { dir, target, env, c, change, passed };
}

test('the reader is given the measured instructions, the lesson and what the lessons around it say, but not why a sketch was drawn', () => {
    const { c, change } = demo();
    // The sentence of this lesson does not name the shapes one after another.
    change(1, {
        scene: JSON.parse(
            JSON.stringify(KINDS.sketch.meta.example, (key, value) => (key === 'said' ? undefined : value)),
        ),
    });
    const text = textForReader(c, ID);
    expect(text.startsWith(readFileSync(join(ROOT, 'skills/verify-lesson/reviewer.md'), 'utf8').trimEnd())).toBe(true);
    expect(text).toContain('"say": "Before anything is charged, the handler checks that the cart has items.');
    expect(text).toContain('### 01-02-every-scene: ');
    expect(text).toContain('"type": "sketch"');
    expect(text).not.toContain(KINDS.sketch.meta.example.why);
});

test('the paths and commands for the reader name the folder of the tool on their computer', () => {
    const { env } = demo();
    const { stdout } = lecture({ ...env, LECTURE_FOLDER: '/home/me/my tools' }, 'review', ID);
    const [, id] =
        /'\/home\/me\/my tools\/courses\/(\S+)\/drafts\/01-01-an-order\/to-review\.md'\n$/.exec(stdout) ?? [];
    expect(id).toBeTruthy();
    const text = readFileSync(join(course(env).draftsDir, ID, 'to-review.md'), 'utf8');
    expect(text).toContain(`\n'/home/me/my tools/lecture' --course ${id} review ${ID} --of `);
    expect(text).toContain(`\n'/home/me/my tools/lecture' --course ${id} stills ${ID}\n`);
    expect(text).not.toContain('~/.repo-lecture');
});

test('a lesson passes as it was read: other words, another picture or other code under it have it read again, a longer rest does not', () => {
    const { c, target, change, passed } = demo();
    expect(passed()).toBe(false);
    answered(c, ID);
    expect(passed()).toBe(true);
    change(3, { pause: 2 });
    expect(passed()).toBe(true);
    change(3, { say: 'The handler checks that there is a cart, and that it has items in it.' });
    expect(passed()).toBe(false);
    answered(c, ID);
    const file = join(target, 'src/orders/create.js');
    writeFileSync(file, readFileSync(file, 'utf8').replaceAll('422', '400'));
    expect(passed()).toBe(false);
});

test('a review given before the maps and histories were left out of what it names still holds', () => {
    const { c, passed } = demo();
    const answer = {
        segments: [1, 2, 3, 4, 5, 6].map((n) => ({ n, say_true: 'yes', picture_true: 'yes', cited: 'yes' })),
    };
    mkdirSync(join(c.draftsDir, ID), { recursive: true });
    // Written by the version before, for the lesson of the demo as it stands: whoever changes that lesson changes this.
    const stored = { mark: '078570e146a6', ...answer, faults: [] };
    writeFileSync(join(c.draftsDir, ID, 'review.json'), JSON.stringify(stored));
    expect(passed()).toBe(true);
});

test('a commit that touches nothing a lesson says keeps its review, though a heat map and a history count it', () => {
    const { c, target, change, passed } = demo();
    const git = (...args: string[]) =>
        spawnSync('git', ['-c', 'user.name=A', '-c', 'user.email=a@example.com', '-C', target, ...args]);
    const commit = (day: string) => {
        writeFileSync(join(target, 'src/unrelated.js'), `export const day = '${day}';\n`);
        git('add', '.');
        expect(git('commit', '-qm', 'a commit', '--date', `${day}T12:00:00`).status).toBe(0);
        return git('rev-parse', 'HEAD').stdout.toString().trim();
    };
    git('init', '-q');
    const [first, second] = ['2025-01-10', '2025-02-10'].map(commit);
    change(1, { scene: { type: 'heatmap', marks: [] } });
    change(2, {
        scene: {
            type: 'history',
            path: 'src',
            moments: [
                { day: '2025-01-10', label: 'The first', commit: first },
                { day: '2025-02-10', label: 'The second', commit: second },
            ],
        },
    });
    answered(c, ID);
    expect(passed()).toBe(true);
    commit('2025-03-10');
    expect(passed()).toBe(true);
});

test('what was asked for is not published when the code it shows changed after the review was looked at', async () => {
    const { c, dir, target } = demo();
    const file = join(target, 'src/orders/create.js');
    const build = async (keepAlive?: () => Promise<void>) => {
        writeFileSync(file, readFileSync(file, 'utf8').replaceAll('400', '422'));
        return buildRequestedLesson(c, ID, { silent: true, keepAlive });
    };
    answered(c, ID);
    let asked = 0;
    const changesCode = async () => {
        asked++;
        if (asked === 2) writeFileSync(file, readFileSync(file, 'utf8').replaceAll('422', '400'));
    };
    await expect(build(changesCode)).rejects.toThrow('did not pass a review as it is now');
    expect(asked).toBe(2);
    expect(existsSync(join(dir, 'versions', ID))).toBe(false);
    expect(await build()).toMatchObject({ version: 1, reviewed: true });
});

test('a damaged plan keeps nobody from having a lesson read', () => {
    const { c, dir } = demo();
    writeFileSync(join(dir, 'programme.json'), '{');
    expect(textForReader(c, ID)).toContain('### 01-02-every-scene: ');
});

test('what an outline shows of the code belongs to what was read', () => {
    const { c, target, change, passed } = demo();
    change(1, { scene: KINDS.outline.meta.example });
    answered(c, ID);
    expect(passed()).toBe(true);
    const file = join(target, 'src/orders/create.js');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nexport const more = 1;\n`);
    expect(passed()).toBe(false);
});

test('a fault, or words or a picture nobody could prove, does not pass until another reader finds nothing', () => {
    const { c, passed } = demo();
    answered(c, ID, [FAULT]);
    expect([prepareReview(c, ID).open, passed()]).toEqual([{ faults: [FAULT], unprovenSegments: [] }, false]);
    // The next reader is not told what the one before thought.
    expect(textForReader(c, ID)).not.toContain(FAULT.wrong);
    answered(c, ID, [], {
        2: { say_true: 'cannot tell' },
        5: { picture_true: 'cannot tell' },
        6: { cited: 'cannot tell' },
    });
    expect([prepareReview(c, ID).open, passed()]).toEqual([{ faults: [], unprovenSegments: [2, 5] }, false]);
    answered(c, ID);
    expect(passed()).toBe(true);
});

test('an answer that leaves something out, proves nothing or is about another text is refused', () => {
    const { c, change } = demo();
    expect(() => answered(c, ID, [], { 4: { n: 3 } })).toThrow('the lesson has 6 segments: answer once for each');
    expect(() => answered(c, ID, [{ ...FAULT, lines: [900, 901] }])).toThrow(
        'lines 900 to 901 are not inside src/orders/create.js, which has 13',
    );
    // One line past the end, before the first, and backwards.
    for (const lines of [[14], [0, 2], [9, 7]])
        expect(() => answered(c, ID, [{ ...FAULT, lines }]), lines.join()).toThrow(
            'the proof of the fault in segment 3',
        );
    expect(() => answered(c, ID, [{ ...FAULT, lines: [13] }])).not.toThrow();
    expect(() => answered(c, ID, [{ ...FAULT, file: '.env' }])).toThrow('the proof of the fault in segment 3');
    expect(() => answered(c, ID, [{ ...FAULT, n: 7 }])).toThrow('there is no segment 7');
    expect(() => answered(c, ID, [], { 2: { cited: 'no' } })).toThrow('segment 2 has a "no" and no fault');
    expect(() =>
        answered(c, ID, [], {}, () =>
            change(2, { say: 'The handler looks for the cart of whoever sent the request.' }),
        ),
    ).toThrow('was changed after it was given to the reviewer');
});

test('what the viewer asked for is neither built nor closed before it passed; what a person builds by hand is, even beside a damaged review', async () => {
    const { c, dir, env } = demo();
    mkdirSync(join(dir, 'drafts', ID), { recursive: true });
    writeFileSync(join(dir, 'drafts', ID, 'review.json'), '{"mark": ');
    expect(lecture(env, 'build', ID, '--silent')).toMatchObject({
        status: 0,
        stdout: expect.stringMatching(/, without a voice, not reviewed\n$/),
    });
    addRequest(c, { kind: 'write-lesson', lesson: ID });
    const { ticket } = claimNextRequest(c) ?? expect.unreachable();
    const refused = `the lesson ${ID} did not pass a review as it is now: lecture review ${ID} says what is open`;
    const agent = await agentOf(env);
    expect(await agent('build', ID, '--ticket', ticket)).toMatchObject({ status: 1, stderr: `${ID}: ${refused}\n` });
    await buildLesson(c, ID, { silent: true });
    expect(() => closeRequest(c, ticket, 'done')).toThrow(`this is not done: ${refused}`);
    answered(c, ID);
    expect(await agent('build', ID, '--silent', '--ticket', ticket)).toMatchObject({
        status: 0,
        stdout: expect.stringMatching(/, without a voice\n$/),
    });
    closeRequest(c, ticket, 'done');
});

test('the reader is told how much was kept, and the writer what was found', () => {
    const { c, env } = demo();
    const [, of] = /--of (\w+) /.exec(textForReader(c, ID)) ?? [];
    const segments = [1, 2, 3, 4, 5, 6].map((n) => ({
        n,
        say_true: n === 3 ? 'no' : 'yes',
        picture_true: n === 5 ? 'cannot tell' : 'yes',
        cited: 'yes',
    }));
    const answer = JSON.stringify({
        segments,
        faults: [{ ...FAULT, wrong: 'It also stops a cart\nthat is not there.' }],
    });
    const handIn = (input: string) =>
        spawnSync('node', [join(ROOT, 'engine/cli.ts'), 'review', ID, '--of', of, '--answer', '-'], {
            env: { PATH: process.env.PATH, ...env } as NodeJS.ProcessEnv,
            input,
            encoding: 'utf8',
        });
    expect(handIn(answer)).toMatchObject({ status: 0, stderr: '', stdout: 'kept, 1 fault, 1 not known\n' });
    const { stdout } = lecture(env, 'review', ID);
    expect(stdout).toContain(
        `segment 3, say, medium: "${FAULT.quote}"\n  ${FAULT.wrong} (src/orders/create.js, lines 7 to 9)\n  Say instead: `,
    );
    expect(stdout.trimEnd().split('\n').at(-1)).toContain(`${ID}  1 fault, 1 not known. `);
    expect(handIn('yes').stderr).toMatch(/^the answer is not JSON: /);
});
