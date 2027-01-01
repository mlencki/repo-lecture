// The queue: what is asked for, in which order an agent is given it, and who may close it.
import { existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { readDocument, writeDocument } from '../engine/server/course/documents.ts';
import { addNote, answerNote } from '../engine/server/course/notes.ts';
import { rewritePlan, skipModule } from '../engine/server/course/plan.ts';
import { addMissingLessons, addRequest, requestNextStep } from '../engine/server/course/queue/add.ts';
import { waitForRequest } from '../engine/server/course/queue/agent-presence.ts';
import { cancelBulkRequests, cancelRequest } from '../engine/server/course/queue/cancel.ts';
import { readRequests } from '../engine/server/course/queue/request-files.ts';
import { ABANDONED_AFTER_MINUTES } from '../engine/server/course/queue/rules.ts';
import {
    answerAgentQuestion,
    askViewer,
    claimNextRequest,
    closeRequest,
    reportProgress,
} from '../engine/server/course/queue/work.ts';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { splitBulkRequests } from '../engine/server/course/upgrade.ts';
import { buildLesson } from '../engine/server/lesson/build.ts';
import { agentOf, answered, copyDemo, course, lecture } from './helpers.ts';

const WRITTEN = '01-01-an-order';
const PLANNED = '01-03-payments';
function demo() {
    const copy = copyDemo();
    return { ...copy, c: course(copy.env) };
}
/** Makes the request an agent works on look as if it had given no sign for so many minutes. */
function quiet(dir: string, id: string, minutes: number) {
    const then = new Date(Date.now() - minutes * 60_000);
    utimesSync(join(dir, 'queue/working', `${id}.json`), then, then);
}
const question = (c: Parameters<typeof addNote>[0]) =>
    addNote(c, { lesson: WRITTEN, time: 0, text: 'Why?', kind: 'question' }).id;
const kinds = (c: Parameters<typeof readRequests>[0]) =>
    readRequests(c).map(({ kind, lesson, state }) => [kind, lesson, state]);

describe('asking', () => {
    test('the same wish twice is one request, and new words are added to it', () => {
        const { c } = demo();
        const first = addRequest(c, { kind: 'revise-programme', comment: 'More about payments' });
        expect(addRequest(c, { kind: 'revise-programme', comment: 'More about payments' }).id).toBe(first.id);
        expect(addRequest(c, { kind: 'revise-programme', comment: 'Shorter' })).toMatchObject({
            id: first.id,
            comment: 'More about payments\nShorter',
        });
        expect(readRequests(c)).toHaveLength(1);
        // Words that stand inside the earlier ones may say the opposite.
        addRequest(c, { kind: 'refresh-map', comment: 'Do not use diagrams' });
        expect(addRequest(c, { kind: 'refresh-map', comment: 'use diagrams' }).comment).toBe(
            'Do not use diagrams\nuse diagrams',
        );
    });

    test('a damaged plan keeps no agent from the request that repairs it', () => {
        const { c, dir } = demo();
        addRequest(c, { kind: 'write-lesson', lesson: PLANNED });
        const { id } = addRequest(c, { kind: 'revise-programme' });
        const plan = join(dir, 'programme.json');
        writeFileSync(plan, readFileSync(plan, 'utf8').slice(0, 200));
        expect(claimNextRequest(c)?.id).toBe(id);
        expect(kinds(c)).toContainEqual(['write-lesson', PLANNED, 'waiting']);
    });

    test('what is being done is not asked for again, unless there is something new to say', () => {
        const { c } = demo();
        const { id } = addRequest(c, { kind: 'write-lesson', lesson: PLANNED });
        claimNextRequest(c);
        expect(addRequest(c, { kind: 'write-lesson', lesson: PLANNED }).id).toBe(id);
        expect(addRequest(c, { kind: 'write-lesson', lesson: PLANNED, comment: 'With a diagram' }).id).not.toBe(id);
    });

    test.each([
        ['a lesson with no name', { kind: 'write-lesson' }],
        ['a kind there is not', { kind: 'write-all' }],
        ['a field that does not belong to the kind', { kind: 'profile-changed', lesson: PLANNED }],
        ['a lesson the course does not have', { kind: 'write-lesson', lesson: '09-09-nope' }],
        ['a module the map does not have', { kind: 'refresh-map', module: 'cellar' }],
        ['a module that is a path', { kind: 'refresh-map', module: '../orders' }],
        ['a note that is not there', { kind: 'answer-note', note: 'n1' }],
    ])('%s is refused', (_what, asked) => {
        const { c } = demo();
        expect(() => addRequest(c, asked as never)).toThrow();
        expect(readRequests(c)).toEqual([]);
    });

    test('all that is not made is one request for each lesson, without those left out', () => {
        const { c } = demo();
        const lessons = (readDocument(c, 'programme')?.modules ?? [])
            .filter((each) => each.depth !== 'skip')
            .flatMap((each) => each.lessons);
        addMissingLessons(c, [WRITTEN]);
        expect(readRequests(c).map(({ lesson }) => lesson)).toEqual(
            lessons.map(({ id }) => id).filter((id) => id !== WRITTEN),
        );
        expect(readRequests(c).every(({ rest }) => rest)).toBe(true);
        cancelBulkRequests(c);
        expect(readRequests(c)).toEqual([]);
    });
});

describe('the order', () => {
    test('answers, then changes of the plan, then a lesson asked for, then the rest', () => {
        const { c } = demo();
        addMissingLessons(c, []);
        addRequest(c, { kind: 'write-lesson', lesson: PLANNED });
        addRequest(c, { kind: 'revise-programme', comment: 'Shorter' });
        addRequest(c, { kind: 'answer-note', note: question(c) });
        const order = Array.from({ length: 4 }, () => claimNextRequest(c));
        expect(order.map((request) => request?.kind)).toEqual([
            'answer-note',
            'revise-programme',
            'write-lesson',
            'write-lesson',
        ]);
        // Asked for by itself, it went before the lessons it waited among.
        expect(order[2]).toMatchObject({ lesson: PLANNED });
        expect(order[2]?.rest).toBeUndefined();
        expect(order[3]?.rest).toBe(true);
    });

    test('a lesson the viewer leaves out meanwhile is no longer waited for', () => {
        const { c } = demo();
        addRequest(c, { kind: 'write-lesson', lesson: PLANNED });
        skipModule(c, { module: 'orders', skipped: true });
        expect(readRequests(c)).toEqual([]);
        expect(claimNextRequest(c)).toBeNull();
    });
});

describe('an agent at work', () => {
    test('says what it does, and closes the request with what it was given for it', () => {
        const { c } = demo();
        addRequest(c, { kind: 'profile-changed' });
        const { ticket, id } = claimNextRequest(c) ?? expect.unreachable();
        reportProgress(c, ticket, 'Reading the profile');
        expect(readRequests(c)[0]).toMatchObject({ state: 'working', doing: 'Reading the profile', quiet: 0 });
        closeRequest(c, ticket, 'done');
        expect(readRequests(c)[0]).toMatchObject({ id, state: 'done', ended: expect.any(String) });
        expect(readRequests(c)[0].doing).toBeUndefined();
    });

    test('that left is replaced by the next one, and learns of it when it comes back', () => {
        const { c, dir } = demo();
        addRequest(c, { kind: 'profile-changed' });
        const first = claimNextRequest(c) ?? expect.unreachable();
        quiet(dir, first.id, ABANDONED_AFTER_MINUTES - 1);
        expect(claimNextRequest(c)).toBeNull();
        quiet(dir, first.id, ABANDONED_AFTER_MINUTES);
        expect(readCourseState(c).agent.is).toBe('quiet');
        const second = claimNextRequest(c) ?? expect.unreachable();
        expect(second).toMatchObject({ id: first.id, attempt: 2 });
        expect(() => closeRequest(c, first.ticket, 'done')).toThrow('another agent took it over');
        closeRequest(c, second.ticket, 'done');
    });

    test('whose request the viewer stopped is told at its next word', () => {
        const { c } = demo();
        addRequest(c, { kind: 'write-lesson', lesson: PLANNED });
        const { ticket, id } = claimNextRequest(c) ?? expect.unreachable();
        cancelRequest(c, id);
        expect(() => reportProgress(c, ticket, 'Writing')).toThrow('the viewer stopped it');
        expect(readRequests(c)).toEqual([]);
    });

    test('asks the viewer, does other things meanwhile, and gets the answer before all else', () => {
        const { c } = demo();
        addRequest(c, { kind: 'write-lesson', lesson: PLANNED });
        const { ticket, id } = claimNextRequest(c) ?? expect.unreachable();
        askViewer(c, ticket, 'Which payment service is the live one?');
        expect(readCourseState(c).agent).toMatchObject({
            is: 'asks',
            on: { question: 'Which payment service is the live one?' },
        });
        expect(readCourseState(c).lessons.find((lesson) => lesson.id === PLANNED)?.work?.state).toBe('asking');
        expect(claimNextRequest(c)).toBeNull();
        addRequest(c, { kind: 'answer-note', note: question(c) });
        answerAgentQuestion(c, id, 'The second one');
        expect(claimNextRequest(c)).toMatchObject({ id, answer: 'The second one', attempt: 2 });
        expect(() => answerAgentQuestion(c, id, 'Again')).toThrow('no longer open');
    });
});

describe('done is what the files say', () => {
    test('a lesson: when it was published after the request was taken', async () => {
        const { c } = demo();
        await buildLesson(c, WRITTEN, { silent: true });
        const old = new Date(Date.now() - 60_000);
        utimesSync(join(c.dir, 'versions', WRITTEN, '1', 'film.json'), old, old);
        addRequest(c, { kind: 'write-lesson', lesson: WRITTEN });
        const { ticket } = claimNextRequest(c) ?? expect.unreachable();
        expect(() => closeRequest(c, ticket, 'done')).toThrow('was not published');
        await buildLesson(c, WRITTEN, { silent: true });
        answered(c, WRITTEN);
        closeRequest(c, ticket, 'done');
    });

    test('an answer: when the note has one', () => {
        const { c } = demo();
        const note = question(c);
        addRequest(c, { kind: 'answer-note', note });
        const { ticket } = claimNextRequest(c) ?? expect.unreachable();
        expect(() => closeRequest(c, ticket, 'done')).toThrow('has no answer');
        answerNote(c, note, 'Because.');
        closeRequest(c, ticket, 'done');
    });

    test('a new course goes on by itself: the map, then the plan once the viewer said who they are', () => {
        const { c, dir } = demo();
        const [map, programme] = ['map.json', 'programme.json'].map((name) => readFileSync(join(dir, name), 'utf8'));
        for (const name of ['map.json', 'programme.json', 'profile.json']) rmSync(join(dir, name));
        requestNextStep(c);
        requestNextStep(c);
        expect(kinds(c)).toEqual([['refresh-map', undefined, 'waiting']]);
        const reading = claimNextRequest(c) ?? expect.unreachable();
        writeFileSync(join(dir, 'map.json'), map);
        closeRequest(c, reading.ticket, 'done');
        expect(claimNextRequest(c)).toBeNull();
        writeDocument(c, 'profile', { about: '' });
        requestNextStep(c);
        const planning = claimNextRequest(c) ?? expect.unreachable();
        expect(planning.kind).toBe('revise-programme');
        rewritePlan(c, '', JSON.parse(programme));
        closeRequest(c, planning.ticket, 'done');
        expect(claimNextRequest(c)).toBeNull();
    });
});

describe('waiting', () => {
    test('ends when there is something, and takes nothing', async () => {
        const { c } = demo();
        const waited = waitForRequest(c, 10_000);
        addRequest(c, { kind: 'profile-changed' });
        expect(await waited).toBe(true);
        expect(readRequests(c)[0].state).toBe('waiting');
        expect(readCourseState(c).agent.is).toBe('ready');
    });

    test('ends with nothing at its limit, and with an error when the course is deleted, which is not made again', async () => {
        const { c, dir } = demo();
        expect(await waitForRequest(c, 0)).toBe(false);
        rmSync(join(dir, 'course.json'));
        rmSync(join(dir, 'queue'), { recursive: true });
        await expect(waitForRequest(c, 5000)).rejects.toThrow('deleted');
        expect(existsSync(join(dir, 'queue'))).toBe(false);
    });
});

test('the course does not ask again for a document a newer version of the tool wrote', () => {
    const { c, dir } = demo();
    for (const [name, kind] of [
        ['programme.json', 'revise-programme'],
        ['map.json', 'refresh-map'],
    ]) {
        const text = readFileSync(join(dir, name), 'utf8');
        writeFileSync(join(dir, name), JSON.stringify({ ...JSON.parse(text), format: 99 }));
        requestNextStep(c);
        expect(readRequests(c), name).toEqual([]);
        writeFileSync(join(dir, name), '{');
        requestNextStep(c);
        const [{ id, kind: asked }] = readRequests(c);
        expect(asked).toBe(kind);
        cancelRequest(c, id);
        writeFileSync(join(dir, name), text);
    }
});

test('a map or a plan is done when it was written after the request was first taken, and is without an error', () => {
    const { c, dir } = demo();
    mkdirSync(join(dir, 'map'));
    writeFileSync(join(dir, 'map/orders.json'), readFileSync(join(dir, 'map.json')));
    const long = new Date(Date.now() - 60_000);
    for (const [file, request] of [
        ['map.json', { kind: 'refresh-map' }],
        ['map/orders.json', { kind: 'refresh-map', module: 'orders' }],
        ['programme.json', { kind: 'revise-programme' }],
    ] as const) {
        const path = join(dir, file);
        const text = readFileSync(path, 'utf8');
        utimesSync(path, long, long);
        addRequest(c, request);
        const taken = claimNextRequest(c) ?? expect.unreachable();
        expect(() => closeRequest(c, taken.ticket, 'done'), file).toThrow(`${file} was not written`);
        writeFileSync(path, text.replace(/"(summary|title)": "/, `$&ghp_${'a1B2'.repeat(9)} `));
        expect(() => closeRequest(c, taken.ticket, 'done'), file).toThrow(`${file}: a text in it looks like a secret`);
        writeFileSync(path, '{');
        expect(() => closeRequest(c, taken.ticket, 'done'), file).toThrow(`${file} is not JSON`);
        writeFileSync(path, text);
        // Written, and then asked about: the answer takes it into the hands of the agent a second time.
        askViewer(c, taken.ticket, 'Is this right?');
        const wasWritten = new Date(Date.now() - 5000);
        utimesSync(path, wasWritten, wasWritten);
        const asking = join(dir, 'queue/asking', `${taken.id}.json`);
        const stored = JSON.parse(readFileSync(asking, 'utf8'));
        writeFileSync(asking, JSON.stringify({ ...stored, begun: new Date(Date.now() - 10_000).toISOString() }));
        answerAgentQuestion(c, taken.id, 'Yes');
        closeRequest(c, claimNextRequest(c)?.ticket ?? expect.unreachable(), 'done');
    }
});

test('what an earlier version asked for as one request for many lessons is taken apart', () => {
    const { c, dir } = demo();
    mkdirSync(join(dir, 'queue/working'), { recursive: true });
    mkdirSync(join(dir, 'queue/done'), { recursive: true });
    const old = { created: '2026-12-01T10:00:00.000Z', kind: 'write-all' };
    writeFileSync(join(dir, 'queue/working/a1.json'), JSON.stringify({ ...old, id: 'a1' }));
    writeFileSync(join(dir, 'queue/done/a0.json'), JSON.stringify({ ...old, id: 'a0' }));
    splitBulkRequests(c, [WRITTEN]);
    expect(readRequests(c).some(({ id }) => id === 'a1')).toBe(false);
    expect(
        readRequests(c).filter(({ kind, rest, state }) => kind === 'write-lesson' && rest && state === 'waiting')
            .length,
    ).toBeGreaterThan(0);
    expect(readRequests(c).at(-1)).toMatchObject({ id: 'a0', state: 'done' });
});

test('a request that cannot be worked on stops no other: it is no request, and is named', () => {
    const { c, dir, env } = demo();
    mkdirSync(join(dir, 'queue/waiting'), { recursive: true });
    const wrong = { 'a1.json': { kind: 'write-lesson', lesson: 'intro' }, 'a2.json': { kind: 'write-lesson' } };
    for (const [name, request] of Object.entries(wrong))
        writeFileSync(
            join(dir, 'queue/waiting', name),
            JSON.stringify({ ...request, id: name.slice(0, -5), created: '2026-12-01T10:00:00.000Z' }),
        );
    // One that has ended is part of the history, whatever its lesson was called.
    mkdirSync(join(dir, 'queue/done'));
    writeFileSync(
        join(dir, 'queue/done/a0.json'),
        JSON.stringify({ ...wrong['a1.json'], id: 'a0', created: '2026-12-01T10:00:00.000Z' }),
    );
    addRequest(c, { kind: 'profile-changed' });
    expect(claimNextRequest(c)).toMatchObject({ kind: 'profile-changed' });
    expect(readRequests(c)).toContainEqual(expect.objectContaining({ id: 'a0', lesson: 'intro', state: 'done' }));
    expect(lecture(env, 'check').stdout).not.toContain('queue/done');
    expect(lecture(env, 'check').stdout).toMatch(
        /ERROR queue\/waiting\/a1\.json is not a request\n.*ERROR queue\/waiting\/a2\.json is not a request\n/,
    );
});

test('a lesson of a skipped module is not asked for, and whoever asks is told why', async () => {
    const { c, dir, env } = demo();
    const file = join(dir, 'programme.json');
    const programme = JSON.parse(readFileSync(file, 'utf8'));
    programme.modules[0].depth = 'skip';
    writeFileSync(file, JSON.stringify(programme));
    const said = `this lesson is in "${programme.modules[0].title}", which is skipped: include it in the plan first`;
    expect(() => addRequest(c, { kind: 'write-lesson', lesson: WRITTEN })).toThrow(said);
    const agent = await agentOf(env);
    expect(await agent('queue', 'add', 'write-lesson', '--lesson', WRITTEN)).toMatchObject({
        status: 1,
        stderr: `${said}\n`,
    });
    // A question about one that was watched is still answered.
    addRequest(c, { kind: 'answer-note', note: question(c), lesson: WRITTEN });
    expect(claimNextRequest(c)).toMatchObject({ kind: 'answer-note' });
});

test('an agent that asks for a lesson the course does not have is told so', async () => {
    const { c, env } = demo();
    const agent = await agentOf(env);
    expect(await agent('queue', 'add', 'write-lesson', '--lesson', '09-09-nope')).toMatchObject({
        status: 1,
        stderr: 'this lesson is not in the course\n',
    });
    expect(readRequests(c)).toEqual([]);
});

test('two programs that ask at the same time leave no request out and no half file', async () => {
    const { c, env } = demo();
    const agent = await agentOf(env);
    const asked = await Promise.all(
        Array.from({ length: 6 }, (_, index) =>
            agent('queue', 'add', 'revise-programme', '--comment', `wish ${index}`),
        ),
    );
    expect(asked.map(({ status }) => status)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(readRequests(c)).toHaveLength(1);
    expect(readRequests(c)[0].comment?.split('\n').sort()).toEqual(
        Array.from({ length: 6 }, (_, index) => `wish ${index}`),
    );
});

test('the commands of an agent, from the first to the last', async () => {
    const { c, env } = demo();
    const agent = await agentOf(env);
    const queue = (...args: string[]) => agent('queue', ...args);
    expect((await queue('take')).stdout).toBe('nothing is waiting: go on with queue wait\n');
    addRequest(c, { kind: 'profile-changed' });
    expect((await queue('wait')).stdout).toBe('something is waiting: take it with queue take\n');
    const { ticket, id } = JSON.parse((await queue('take')).stdout);
    expect(ticket).toBe(`${id}.1`);
    expect((await queue('say', ticket, 'Reading')).status).toBe(0);
    expect((await queue('say', ticket)).status).toBe(2);
    expect((await queue('say', id, 'Reading')).stderr).toBe(`${id} is not a ticket: queue take prints one\n`);
    expect((await queue('fail', ticket)).status).toBe(2);
    expect((await queue('fail', ticket, '--reason', 'There is nothing to change')).status).toBe(0);
    expect((await queue()).stdout).toBe(`failed  ${id}  profile-changed    There is nothing to change\n`);
});
