// The state of a course: what the page is told of each lesson, of the agent and of the next step, from the files alone.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import type { Course } from '../engine/server/course/course.ts';
import { writeDocument } from '../engine/server/course/documents.ts';
import { addNote } from '../engine/server/course/notes.ts';
import { addMissingLessons, addRequest } from '../engine/server/course/queue/add.ts';
import { recordAgentSeen } from '../engine/server/course/queue/agent-presence.ts';
import { cancelRequest } from '../engine/server/course/queue/cancel.ts';
import {
    askViewer,
    claimNextRequest,
    closeRequest,
    keepAlive,
    reportProgress,
} from '../engine/server/course/queue/work.ts';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { courseFingerprint } from '../engine/server/course/state/fingerprint.ts';
import { agentStatus, lessonStatus } from '../engine/web/ui/status.ts';
import { copyDemo, course, publish } from './helpers.ts';

const ID = '01-01-an-order';
const write = { kind: 'write-lesson', lesson: ID } as const;
function demo() {
    const copy = copyDemo();
    return { ...copy, c: course(copy.env) };
}
const lesson = (c: Course) => readCourseState(c).lessons.find(({ id }) => id === ID) ?? expect.unreachable();
/** The agent takes what waits and cannot do it. */
const fail = (c: Course) => closeRequest(c, claimNextRequest(c)?.ticket ?? '', 'failed', 'The voice stopped halfway.');

describe('a lesson', () => {
    // What was done, what the state says, and the words the viewer reads for it.
    test.each<
        [string, (c: Course, target: string) => unknown, [watch: string, work?: string], [text: string, note?: string]]
    >([
        ['planned', () => {}, ['nothing'], ['Planned']],
        ['asked for', (c) => addRequest(c, write), ['nothing', 'waiting'], ['Next in line']],
        [
            'asked for after another',
            (c) => {
                addRequest(c, { ...write, lesson: '01-03-payments' });
                addRequest(c, write);
            },
            ['nothing', 'waiting'],
            ['In line, 1 before it'],
        ],
        ['asked for with all the rest', (c) => addMissingLessons(c, []), ['nothing', 'waiting'], ['Next in line']],
        [
            'being made',
            (c) => {
                addRequest(c, write);
                claimNextRequest(c);
            },
            ['nothing', 'working'],
            ['In progress', 'Started just now'],
        ],
        [
            'the agent needs an answer for',
            (c) => {
                addRequest(c, write);
                askViewer(c, claimNextRequest(c)?.ticket ?? '', 'Which one is live?');
            },
            ['nothing', 'asking'],
            ['Needs your answer'],
        ],
        [
            'that could not be made',
            (c) => {
                addRequest(c, write);
                fail(c);
            },
            ['nothing', 'failed'],
            ['Could not be made', 'The voice stopped halfway.'],
        ],
        [
            'asked for again after that',
            (c) => {
                addRequest(c, write);
                fail(c);
                addRequest(c, write);
            },
            ['nothing', 'waiting'],
            ['Next in line'],
        ],
        ['taken back', (c) => cancelRequest(c, addRequest(c, write).id), ['nothing'], ['Planned']],
        ['made', (c) => publish(c, ID), ['ready'], ['Ready']],
        [
            'made after it had failed',
            async (c) => {
                addRequest(c, write);
                fail(c);
                await new Promise((done) => setTimeout(done, 5));
                await publish(c, ID);
            },
            ['ready'],
            ['Ready'],
        ],
        [
            'made, and asked for again',
            async (c) => {
                await publish(c, ID);
                addRequest(c, write);
            },
            ['ready', 'waiting'],
            ['Ready', 'A new version is in line'],
        ],
        [
            'made, and being made again',
            async (c) => {
                await publish(c, ID);
                addRequest(c, write);
                claimNextRequest(c);
            },
            ['ready', 'working'],
            ['Ready', 'A new version is being made'],
        ],
        [
            'made, while the agent needs an answer to make it again',
            async (c) => {
                await publish(c, ID);
                addRequest(c, write);
                askViewer(c, claimNextRequest(c)?.ticket ?? '', 'Which one is live?');
            },
            ['ready', 'asking'],
            ['Needs your answer'],
        ],
        [
            'made, and not made again',
            async (c) => {
                await publish(c, ID);
                await new Promise((done) => setTimeout(done, 5));
                addRequest(c, write);
                fail(c);
            },
            ['ready', 'failed'],
            ['Could not be made', 'The voice stopped halfway.'],
        ],
        [
            'made of code that has changed since',
            async (c, target) => {
                await publish(c, ID);
                const file = join(target, 'src/orders/create.js');
                writeFileSync(file, readFileSync(file, 'utf8').replace('422', '400'));
            },
            ['changed'],
            ['Code has changed'],
        ],
    ])('%s', async (_name, done, [watch, work], [text, note]) => {
        const { c, target } = demo();
        await done(c, target);
        const state = lesson(c);
        expect([state.watch, state.work?.state]).toEqual([watch, work]);
        const status = lessonStatus(state);
        expect([status.text, status.note]).toEqual([text, note]);
    });

    test('says which excerpts changed, and is as long as its film once there is one', async () => {
        const { c, target } = demo();
        expect(lesson(c).minutes).toBe(1);
        const film = await publish(c, ID);
        expect(lesson(c).minutes).toBeCloseTo(film.total / 60);
        const file = join(target, 'src/orders/create.js');
        writeFileSync(file, readFileSync(file, 'utf8').replace('422', '400'));
        expect(lesson(c).changed).toEqual(['src/orders/create.js 7-9', 'src/orders/create.js 7-11']);
    });
});

test.each<[string, (c: Course) => unknown, text: string]>([
    ['not there', () => {}, 'Not connected'],
    ['not there while something waits', (c) => addRequest(c, write), 'Not connected, 1 in line'],
    ['there with nothing to do', (c) => recordAgentSeen(c), 'Ready'],
    [
        'making a lesson',
        (c) => {
            addRequest(c, write);
            claimNextRequest(c);
        },
        'Making “How an order is made”',
    ],
    [
        'changing the plan',
        (c) => {
            addRequest(c, { kind: 'revise-programme', comment: 'More about carts.' });
            claimNextRequest(c);
        },
        'A change of the plan',
    ],
    [
        'asking the viewer',
        (c) => {
            addRequest(c, write);
            askViewer(c, claimNextRequest(c)?.ticket ?? '', 'Which one is live?');
        },
        'Needs your answer',
    ],
])('the agent is %s: the viewer reads it in a few words', (_name, done, text) => {
    const { c } = demo();
    done(c);
    expect(agentStatus(readCourseState(c)).text).toBe(text);
});

test('the next step of a new course: who it is for, then the code, then a first lesson, then none', async () => {
    const { c, dir } = demo();
    const files = Object.fromEntries(
        ['map.json', 'programme.json'].map((name) => [name, readFileSync(join(dir, name), 'utf8')]),
    );
    for (const name of ['map.json', 'programme.json', 'profile.json']) rmSync(join(dir, name));
    expect(readCourseState(c).step).toBe('profile');
    // Skipped is an answer too.
    writeDocument(c, 'profile', { about: '' });
    expect(readCourseState(c).step).toBe('code');
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    expect(readCourseState(c).step).toBe('plan');
    await publish(c, ID);
    expect(readCourseState(c).step).toBeUndefined();
});

test('a question of the viewer says how far its answer is', () => {
    const { c } = demo();
    const note = addNote(c, { lesson: ID, time: 1, text: 'Why?', kind: 'question' });
    const work = () => readCourseState(c).notes[0].work?.state;
    expect(work()).toBeUndefined();
    addRequest(c, { kind: 'answer-note', note: note.id });
    expect(work()).toBe('waiting');
    fail(c);
    expect(work()).toBe('failed');
});

test('one broken file is a problem the page shows, not a page that cannot be read', async () => {
    const broken = async (breakIt: (dir: string) => void) => {
        const { c, dir } = demo();
        await publish(c, ID);
        breakIt(dir);
        return readCourseState(c);
    };
    const film = (text: string) => broken((dir) => writeFileSync(join(dir, 'versions', ID, '1/film.json'), text));
    for (const text of ['{"id": "01-01-an-or', '{"segments":[]}'])
        expect((await film(text)).lessons[0].watch).toBe('broken');
    const folder = await broken((dir) => {
        rmSync(join(dir, 'programme.json'));
        mkdirSync(join(dir, 'programme.json'));
    });
    expect(folder.documents.programme).toBeNull();
    expect(folder.problems.join('\n')).toMatch(/programme\.json/);
    const notes = await broken((dir) => writeFileSync(join(dir, 'notes'), 'x'));
    expect(notes.notes).toEqual([]);
    expect(notes.problems.join('\n')).toMatch(/notes/);
});

test('an open page is told of what the viewer sees, and not of each sign the agent gives', async () => {
    const { c, target } = demo();
    await publish(c, ID);
    let last = courseFingerprint(c);
    const changed = (how: () => unknown) => {
        how();
        const now = courseFingerprint(c);
        const differs = now !== last;
        last = now;
        return differs;
    };
    expect(changed(() => {})).toBe(false);
    expect(changed(() => addRequest(c, write))).toBe(true);
    expect(changed(() => claimNextRequest(c))).toBe(true);
    expect(changed(() => writeFileSync(join(target, 'src/orders/create.js'), 'export {};\n'))).toBe(true);
    // A file no lesson stands on is nothing the page shows.
    expect(changed(() => writeFileSync(join(target, 'NEWS.md'), 'news\n'))).toBe(false);
});

test('a file that strayed among the versions does not keep an open page from being told', () => {
    const { c, dir } = demo();
    mkdirSync(join(dir, 'versions'), { recursive: true });
    writeFileSync(join(dir, 'versions/.DS_Store'), '');
    const before = courseFingerprint(c);
    addRequest(c, write);
    expect(courseFingerprint(c)).not.toBe(before);
});

test('a sign of life of the agent is no news for the page; what it says is', async () => {
    const { c } = demo();
    addRequest(c, { kind: 'profile-changed' });
    const { ticket } = claimNextRequest(c) ?? expect.unreachable();
    recordAgentSeen(c);
    const before = courseFingerprint(c);
    await new Promise((done) => setTimeout(done, 20));
    keepAlive(c, ticket);
    recordAgentSeen(c);
    expect(courseFingerprint(c)).toBe(before);
    reportProgress(c, ticket, 'Reading');
    expect(courseFingerprint(c)).not.toBe(before);
});

test('the sizes of the modules follow the survey and the map', () => {
    const { c, dir } = demo();
    mkdirSync(join(dir, 'facts'));
    const survey = (lines: number) =>
        writeFileSync(
            join(dir, 'facts/tree.json'),
            JSON.stringify({ files: [{ source: { file: 'src/payments.js' }, language: 'JavaScript', lines }] }),
        );
    survey(9);
    expect(readCourseState(c).sizes).toEqual({ shop: 9 });
    survey(100);
    expect(readCourseState(c).sizes).toEqual({ shop: 100 });
    const map = JSON.parse(readFileSync(join(dir, 'map.json'), 'utf8'));
    map.modules[0].paths.push('src/payments.js');
    map.modules[1].paths = ['src/app.js'];
    writeFileSync(join(dir, 'map.json'), JSON.stringify(map));
    expect(readCourseState(c).sizes).toEqual({ orders: 100 });
});
