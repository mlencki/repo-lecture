import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { KINDS } from '../engine/scenes/schemas.ts';
import { checkCourse } from '../engine/server/course/check.ts';
import { checkLesson } from '../engine/server/lesson/check.ts';
import { measureCodeTiles } from '../engine/server/lesson/film/code-tiles.ts';
import { prepareDraft } from '../engine/server/lesson/prepare.ts';
import { readLesson } from '../engine/server/lesson/read-lessons.ts';
import { copyDemo, course, lecture, WRITABLE } from './helpers.ts';

const ID = '01-01-an-order';

/** A copy of the demo whose lesson was changed, perhaps saved under another id. */
function changed(change: (lesson: any) => void, as = ID, demo = copyDemo()) {
    const lesson = JSON.parse(readFileSync(join(demo.dir, 'lessons', `${ID}.json`), 'utf8'));
    lesson.id = as;
    change(lesson);
    writeFileSync(join(demo.dir, 'lessons', `${as}.json`), JSON.stringify(lesson));
    return demo;
}
/** Puts a picture that shows no lines of code in the second segment, which then says it is not about the target. */
const drawn = (scene: unknown) => (l: any) => Object.assign(l.segments[1], { scene, general: true });
/** The same with an exercise, which only asks: a third segment without a scene follows and says the answer. */
const asked = (scene: unknown) => (l: any) => {
    drawn(scene)(l);
    l.segments.splice(2, 0, { say: 'An error with status four hundred twenty two, and no order.', general: true });
};
const errorsOf = (change: (lesson: any) => void) => checkLesson(course(changed(change).env), ID).errors;

test('the demo lesson has no error and no warning', () => {
    expect(checkLesson(course(copyDemo().env), ID)).toEqual({ errors: [], warnings: [] });
});

test.each([
    ['a field the schema does not know', (l: any) => (l.segments[0].scene.colour = 'red'), /^segment 1: scene: /],
    ['an unknown kind of scene', (l: any) => (l.segments[0].scene = { type: 'hologram' }), /^segment 1: scene/],
    [
        'no scene in the first segment',
        (l: any) => delete l.segments[0].scene,
        /^segment 1: the first segment needs a scene$/,
    ],
    [
        'an id that is not the name of the file',
        (l: any) => (l.id = '01-02-other'),
        /^id: "01-02-other" is not the name of the file$/,
    ],
    ['a text too short to carry a picture', (l: any) => (l.segments[1].say = 'Too short.'), /^segment 2: say: /],
    [
        'lines beyond the end of the file',
        (l: any) => (l.segments[1].scene.lines = [5, 99]),
        /^segment 2: lines 5 to 99 are not inside src\/orders\/create\.js, which has 13$/,
    ],
    ['lines the wrong way round', (l: any) => (l.segments[1].scene.lines = [6, 5]), /^segment 2: lines 6 to 5/],
    [
        'a file outside the target',
        (l: any) => (l.segments[1].scene.file = '../course.json'),
        /^segment 2: \.\.\/course\.json is outside the target$/,
    ],
    [
        'a file that is not there',
        (l: any) => (l.segments[1].scene.file = 'src/none.js'),
        /^segment 2: src\/none\.js is not in the target$/,
    ],
    [
        'a step of the path that does not exist',
        (l: any) => (l.segments[1].scene.path.at = 5),
        /^segment 2: scene\.path\.at: the path has 4 steps$/,
    ],
    [
        'a file of the summary that is not there',
        (l: any) => (l.segments[5].scene.files = ['src/none.js']),
        /^segment 6: src\/none\.js is not in the target$/,
    ],
])('an error: %s', (_name, change, message) => {
    const errors = errorsOf(change);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toMatch(message);
});

test('a sign the voice reads badly is a warning that names the place and the sign', () => {
    const { warnings, errors } = checkLesson(
        course(changed((l) => (l.segments[3].say = 'The status 422 means that order_id cannot be carried out.')).env),
        ID,
    );
    expect(errors).toEqual([]);
    expect(warnings).toEqual([
        'segment 4: say contains "_"; write it as it is spoken and put the written form in "show"',
    ]);
});

test('a file that is not JSON is an error of that lesson', () => {
    const demo = copyDemo();
    writeFileSync(join(demo.dir, 'lessons/01-02-broken.json'), '{ "id": ');
    expect(checkLesson(course(demo.env), '01-02-broken').errors[0]).toMatch(/^not JSON: /);
});

test('a lesson that is not there, or an id that is not one, is said as that and not as a file that is not JSON', () => {
    const c = course(copyDemo().env);
    expect(checkLesson(c, '01-09-not-written').errors).toEqual(['there is no lesson 01-09-not-written in lessons/']);
    expect(checkLesson(c, 'Nine').errors).toEqual(['Nine is not the id of a lesson']);
});

test('the command checks every lesson, goes on after a broken one, and exits 1', () => {
    const demo = changed((l) => (l.segments[1].scene.lines = [5, 99]), '00-01-bad');
    const { status, stdout } = lecture(demo.env, 'check');
    expect(stdout).toMatch(/^00-01-bad\n {2}ERROR segment 2: lines 5 to 99/m);
    expect(stdout).toMatch(/^01-01-an-order {2}6 segments$/m);
    expect(status).toBe(1);
    expect(lecture(demo.env, 'check', ID).status).toBe(0);
});

test('--json gives the result for programs', () => {
    const demo = changed((l) => (l.segments[1].scene.lines = [5, 99]), '00-01-bad');
    const { stdout } = lecture(demo.env, 'check', '--json');
    const result = JSON.parse(stdout);
    expect(result.map((lesson: any) => [lesson.id, lesson.errors.length])).toEqual([
        ['course', 0],
        ['00-01-bad', 1],
        ['01-01-an-order', 0],
        ['01-02-every-scene', 0],
    ]);
});

test('more lines lit than fit on the stage is an error', () => {
    const demo = copyDemo();
    writeFileSync(
        join(demo.target, 'src/long.js'),
        Array.from({ length: 40 }, (_, line) => `// ${line + 1}`).join('\n'),
    );
    changed((l) => (l.segments[1].scene = { type: 'code', file: 'src/long.js', lines: [1, 20] }), ID, demo);
    expect(checkLesson(course(demo.env), ID).errors).toEqual(['segment 2: 20 lines are lit; at most 15 fit']);
});

test('a line too long to be shown whole is an error, lit or not', () => {
    const demo = copyDemo();
    writeFileSync(join(demo.target, 'src/wide.js'), `const short = 1;\nconst wide = '${'x'.repeat(160)}';\n`);
    changed((l) => (l.segments[1].scene = { ...l.segments[1].scene, file: 'src/wide.js', lines: [1, 1] }), ID, demo);
    expect(checkLesson(course(demo.env), ID).errors).toEqual([
        'segment 2: line 2 of src/wide.js is 176 characters wide; at most 104 fit beside a path, notes or a question',
    ]);
    changed((l) => (l.segments[1].scene = { type: 'code', file: 'src/wide.js', lines: [1, 1] }), ID, demo);
    expect(checkLesson(course(demo.env), ID).errors).toEqual([
        'segment 2: line 2 of src/wide.js is 176 characters wide; at most 168 fit',
    ]);
});

test('a diff is held to the lines it draws, the change and a few around it, and not to a line of the file it never shows', () => {
    const demo = copyDemo();
    const lines = Array.from({ length: 40 }, (_, line) => `// ${line + 1}`);
    lines[13] = `const wide = '${'x'.repeat(200)}';`;
    writeFileSync(join(demo.target, 'src/long.js'), lines.join('\n'));
    const diff = (first: number) => (l: any) =>
        (l.segments[1] = {
            say: l.segments[1].say,
            scene: { type: 'diff', file: 'src/long.js', lines: [first, first], before: [] },
        });
    // Line 14 is six lines above the change: a window of fifteen rows would hold it, the diff draws two lines either side.
    changed(diff(20), ID, demo);
    expect(checkLesson(course(demo.env), ID).errors).toEqual([]);
    changed(diff(16), ID, demo);
    expect(checkLesson(course(demo.env), ID).errors).toEqual([
        'segment 2: line 14 of src/long.js is 216 characters wide; at most 168 fit',
    ]);
});

test('a line is as wide as it is drawn: a character the code font lacks takes the room of two', () => {
    const demo = copyDemo();
    // A hundred characters, which the font that stands in for the code font draws about twice as wide.
    writeFileSync(join(demo.target, 'src/comment.js'), `// ${'注'.repeat(100)}\nconst short = 1;\n`);
    changed((l) => (l.segments[1].scene = { type: 'code', file: 'src/comment.js', lines: [2, 2] }), ID, demo);
    expect(checkLesson(course(demo.env), ID).errors).toEqual([
        'segment 2: line 1 of src/comment.js is 203 characters wide; at most 168 fit',
    ]);
});

test('a caption of nothing but spaces is an error', () => {
    expect(errorsOf((l) => (l.segments[1].show = '  '))[0]).toMatch(/^segment 2: show: /);
});

test('a narration file that cannot be read is a stale narration, not a crash', () => {
    const { dir, env } = copyDemo();
    mkdirSync(join(dir, 'drafts', ID), { recursive: true });
    writeFileSync(join(dir, 'drafts', ID, 'narration.wav'), '');
    writeFileSync(join(dir, 'drafts', ID, 'timeline.json'), '');
    expect(checkLesson(course(env), ID)).toEqual({
        errors: [],
        warnings: [
            `the narration was made from other texts or rests, or by another voice: lecture build ${ID} speaks it again`,
        ],
    });
});

test('a course without a lessons folder has no lessons', () => {
    const { dir, env } = copyDemo();
    rmSync(join(dir, 'lessons'), { recursive: true });
    expect(lecture(env, 'check')).toMatchObject({ status: 0, stdout: `course\n  warning ${WRITABLE}\n` });
});

const annotate = (change: object = {}) => ({
    type: 'annotate',
    file: 'src/orders/create.js',
    lines: [5, 11],
    notes: [{ line: 7, text: 'An empty cart stops here.' }],
    ...change,
});

test('annotate is held to the target like code, and its notes to the lit lines', () => {
    expect(errorsOf((l) => (l.segments[1].scene = annotate()))).toEqual([]);
    expect(errorsOf((l) => (l.segments[1].scene = annotate({ file: '../course.json' })))).toEqual([
        'segment 2: ../course.json is outside the target',
    ]);
    expect(errorsOf((l) => (l.segments[1].scene = annotate({ lines: [5, 40] })))).toEqual([
        'segment 2: lines 5 to 40 are not inside src/orders/create.js, which has 13',
    ]);
    expect(errorsOf((l) => (l.segments[1].scene = annotate({ notes: [{ line: 12, text: 'Too far down.' }] })))).toEqual(
        ['segment 2: scene.notes.0.line: outside the lit lines 5 to 11'],
    );
});

test.each([
    [
        'an arrow of a flow',
        {
            type: 'flow',
            nodes: [
                { id: 'a', label: 'A' },
                { id: 'b', label: 'B' },
            ],
            arrows: [{ from: 'a', to: 'nowhere' }],
        },
        /^segment 2: scene\.arrows\.0\.to: there is no node "nowhere"$/,
    ],
    [
        'the place a flow is at',
        {
            type: 'flow',
            nodes: [
                { id: 'a', label: 'A' },
                { id: 'b', label: 'B' },
            ],
            arrows: [{ from: 'a', to: 'b' }],
            at: 'c',
        },
        /^segment 2: scene\.at: there is no node "c"$/,
    ],
    [
        'two nodes of one name',
        {
            type: 'flow',
            nodes: [
                { id: 'a', label: 'A' },
                { id: 'a', label: 'B' },
            ],
            arrows: [],
        },
        /^segment 2: scene\.nodes\.1\.id: "a" is used twice$/,
    ],
    [
        'a move of a state',
        {
            type: 'state',
            states: [
                { id: 'new', label: 'New' },
                { id: 'paid', label: 'Paid' },
            ],
            moves: [{ from: 'gone', to: 'paid', label: 'pay' }],
        },
        /^segment 2: scene\.moves\.0\.from: there is no state "gone"$/,
    ],
    [
        'a message of a sequence',
        { type: 'sequence', parties: ['Browser', 'Shop'], messages: [{ from: 1, to: 3, text: 'POST /orders' }] },
        /^segment 2: scene\.messages\.0\.to: there are 2 parties$/,
    ],
])('%s that names what is not there is an error', (_name, scene, message) => {
    expect(errorsOf((l) => (l.segments[1].scene = scene))[0]).toMatch(message);
});

test('a graph too large to be read on the stage is refused, by segment', () => {
    const states = Array.from({ length: 7 }, (_, index) => ({ id: `s${index}`, label: 'A status of it' }));
    const chain = states
        .slice(1)
        .map((state, index) => ({ from: states[index].id, to: state.id, label: 'charge succeeded' }));
    // Each status with a move to itself takes more room.
    const moves = [...chain, ...['s1', 's3', 's5'].map((id) => ({ from: id, to: id, label: 'tried once more' }))];
    expect(errorsOf(drawn({ type: 'state', states, moves: chain }))).toEqual([]);
    expect(errorsOf(drawn({ type: 'state', states, moves }))[0]).toMatch(
        /^segment 2: scene: too large to read on the stage/,
    );
});

test('the notes of annotate go down the file, one to a line', () => {
    const notes = (...lines: number[]) => lines.map((line) => ({ line, text: 'A remark on this line.' }));
    expect(errorsOf((l) => (l.segments[1].scene = annotate({ notes: notes(7, 11) })))).toEqual([]);
    expect(errorsOf((l) => (l.segments[1].scene = annotate({ notes: notes(7, 7) })))).toEqual([
        'segment 2: scene.notes.1.line: notes go down the file, one to a line; this one follows the note on line 7',
    ]);
    expect(errorsOf((l) => (l.segments[1].scene = annotate({ notes: notes(11, 7) })))).toEqual([
        'segment 2: scene.notes.1.line: notes go down the file, one to a line; this one follows the note on line 11',
    ]);
});

test('a state has at most one move to itself', () => {
    const states = [
        { id: 'unpaid', label: 'Unpaid' },
        { id: 'paid', label: 'Paid' },
    ];
    const moves = [
        { from: 'unpaid', to: 'paid', label: 'charge' },
        { from: 'unpaid', to: 'unpaid', label: 'charge fails' },
        { from: 'unpaid', to: 'unpaid', label: 'retry later' },
    ];
    expect(errorsOf(drawn({ type: 'state', states, moves: moves.slice(0, 2) }))).toEqual([]);
    expect(errorsOf(drawn({ type: 'state', states, moves }))).toEqual([
        'segment 2: scene.moves.2.to: "unpaid" already has a move to itself; put both causes in one name',
    ]);
});

test('a scene never shows a secrets file, even one that is in the target', () => {
    const demo = changed((l) => (l.segments[1].scene = { type: 'code', file: 'config/secrets.yml', lines: [1, 1] }));
    mkdirSync(join(demo.target, 'config'));
    writeFileSync(join(demo.target, 'config/secrets.yml'), 'token: abc\n');
    expect(checkLesson(course(demo.env), ID).errors).toEqual([
        'segment 2: config/secrets.yml is a secrets file and is never shown',
    ]);
});

test('the paths of a tree are held to the target, a folder too, and a secrets file is never named', () => {
    const tree = (...paths: string[]) => drawn({ type: 'tree', entries: paths.map((path) => ({ path })) });
    expect(errorsOf(tree('src/orders/', 'src/app.js', 'package.json'))).toEqual([]);
    expect(errorsOf(tree('src/app.js', 'src/none.js'))).toEqual(['segment 2: src/none.js is not in the target']);
    expect(errorsOf(tree('src/app.js', 'lib/'))).toEqual(['segment 2: lib/ is not in the target']);
    expect(errorsOf(tree('src/app.js', '.env'))).toEqual(['segment 2: .env is a secrets file and is never shown']);
});

test('the file a quotation is about is held to the target', () => {
    const quote = (about: string) =>
        drawn({ type: 'quote', text: 'An order is a copy of the cart.', source: 'a comment', about });
    expect(errorsOf(quote('src/orders/store.js'))).toEqual([]);
    expect(errorsOf(quote('src/none.js'))).toEqual(['segment 2: src/none.js is not in the target']);
    expect(errorsOf(quote('../course.json'))).toEqual(['segment 2: ../course.json is outside the target']);
});

test('a term is held to the target when it shows code, and the lines it shows are what it stands on', () => {
    const term = (change: object = {}) => ({
        type: 'term',
        term: 'handler',
        meaning: 'The function the router calls.',
        file: 'src/routes.js',
        lines: [6, 6],
        ...change,
    });
    const shown = (scene: object) => errorsOf((l) => (l.segments[1] = { say: l.segments[1].say, scene }));
    expect(shown(term())).toEqual([]);
    expect(shown(term({ file: 'src/none.js' }))).toEqual(['segment 2: src/none.js is not in the target']);
    expect(shown(term({ lines: [6, 9] }))).toEqual([
        'segment 2: lines 6 to 9 are not inside src/routes.js, which has 6',
    ]);
    // Without code it shows nothing of the target, and must say what it stands on like any other picture.
    expect(shown(term({ file: undefined, lines: undefined }))[0]).toMatch(
        /^segment 2: says something about the target without evidence/,
    );
});

test('both files of a pair are held to the target, and a line too long for half the stage is refused', () => {
    const pair = (right: object) => ({
        type: 'pair',
        left: { file: 'src/orders/create.js', lines: [1, 11] },
        right: { file: 'src/payments.js', lines: [1, 7], ...right },
        links: [{ from: 11, to: 5, label: 'the call and the function it runs' }],
    });
    const shown = (scene: object) => errorsOf((l) => (l.segments[1] = { say: l.segments[1].say, scene }));
    expect(shown(pair({}))).toEqual([]);
    expect(shown(pair({ file: 'src/none.js' }))).toEqual(['segment 2: src/none.js is not in the target']);
    expect(shown(pair({ file: '.env' }))).toEqual(['segment 2: .env is a secrets file and is never shown']);
    expect(
        shown({
            ...pair({}),
            right: { file: 'src/routes.js', lines: [1, 9] },
            links: [{ from: 10, to: 5, label: 'too far' }],
        }),
    ).toEqual(['segment 2: lines 1 to 9 are not inside src/routes.js, which has 6']);
    expect(shown(pair({ file: 'src/orders/store.js', lines: [5, 7] }))).toEqual([
        'segment 2: line 6 of src/orders/store.js is 89 characters wide; at most 72 fit in one of two panels',
        'segment 2: line 7 of src/orders/store.js is 95 characters wide; at most 72 fit in one of two panels',
    ]);
});

test('the right piece of a fill scene must stand in its line of the file, and only once', () => {
    const fill = (options: string[]) =>
        asked({
            type: 'fill',
            file: 'src/orders/create.js',
            lines: [5, 13],
            line: 12,
            options: [...options, 'other'],
            answer: 1,
        });
    expect(errorsOf(fill(['status']))).toEqual([]);
    expect(errorsOf(fill(['state']))).toEqual([
        'segment 2: the right option "state" is not in line 12 of src/orders/create.js',
    ]);
    expect(errorsOf(fill(['s']))).toEqual([
        'segment 2: the right option "s" is 4 times in line 12 of src/orders/create.js: take a longer piece',
    ]);
});

test('an option of a fill scene much shorter or longer than the gap is a warning: the gap is as wide as the right piece', () => {
    const warned = (options: string[]) =>
        checkLesson(
            course(
                changed(
                    asked({ type: 'fill', file: 'src/orders/create.js', lines: [5, 13], line: 11, options, answer: 1 }),
                ).env,
            ),
            ID,
        ).warnings;
    expect(warned(['payments.charge', 'orders.create', 'carts.find'])).toEqual([]);
    expect(warned(['payments.charge', 'find', 'orders.create', 'payments.charge.again'])).toEqual([
        'segment 2: the gap is as wide as the right option, 15 characters, which gives away that "find", "payments.charge.again" are not it: choose options of about one length',
    ]);
});

test('a recall names an earlier lesson of the course: not this one, a later one, or one that is not written', () => {
    const recall = (from: string) =>
        asked({ type: 'recall', from, question: 'What does an empty cart get?', answer: 'An error with status 422.' });
    const later = (from: string) => checkLesson(course(changed(recall(from), '01-03-later').env), '01-03-later').errors;
    expect(later('01-01-an-order')).toEqual([]);
    expect(later('01-03-later')).toEqual(['segment 2: "01-03-later" is not an earlier lesson of the course']);
    expect(later('01-09-not-written')).toEqual([
        'segment 2: "01-09-not-written" is not an earlier lesson of the course',
    ]);
    expect(errorsOf(recall('01-02-every-scene'))).toEqual([
        'segment 2: "01-02-every-scene" is not an earlier lesson of the course',
    ]);
});

test('which lesson is earlier is read from the programme, where an id is a name and not a place', () => {
    const recall = asked({
        type: 'recall',
        from: '01-02-every-scene',
        question: 'What does an empty cart get?',
        answer: 'An error with status 422.',
    });
    const demo = changed(recall);
    const file = join(demo.dir, 'programme.json');
    const programme = JSON.parse(readFileSync(file, 'utf8'));
    programme.modules[0].lessons.reverse();
    writeFileSync(file, JSON.stringify(programme));
    expect(programme.modules[0].lessons.map((lesson: { id: string }) => lesson.id).slice(-2)).toEqual([
        '01-02-every-scene',
        ID,
    ]);
    expect(checkLesson(course(demo.env), ID).errors).toEqual([]);
    const back = (l: any) =>
        asked({
            type: 'recall',
            from: ID,
            question: 'What does an empty cart get?',
            answer: 'An error with status 422.',
        })(l);
    expect(checkLesson(course(changed(back, '01-02-every-scene', demo).env), '01-02-every-scene').errors).toEqual([
        `segment 2: "${ID}" is not an earlier lesson of the course`,
    ]);
});

test('an exercise with an answer only asks: the segment after it has no scene and says the answer', () => {
    const quiz = {
        type: 'quiz',
        question: 'What does an empty cart get?',
        options: ['An order', 'An error'],
        answer: 2,
    };
    // The demo lesson goes on with a scene of its own after the second segment.
    expect(errorsOf(drawn(quiz))).toEqual([
        'segment 2: the scene quiz only asks: the next segment, without a scene, says the answer',
    ]);
    expect(errorsOf(asked(quiz))).toEqual([]);
    // As the last segment of a lesson it is as wrong.
    expect(
        errorsOf((l) =>
            l.segments.push({ say: 'What does a customer with an empty cart get?', scene: quiz, general: true }),
        ),
    ).toEqual(['segment 7: the scene quiz only asks: the next segment, without a scene, says the answer']);
    // A rating has no answer, and a walk or an explore scene is finished by the viewer: nothing has to follow them.
    expect(errorsOf(drawn({ type: 'rate' }))).toEqual([]);
});

test('a sentence of nothing but spaces is an error', () => {
    expect(errorsOf((lesson) => (lesson.segments[1].say = ' '.repeat(40)))[0]).toMatch(/^segment 2: say: too short/);
});

test('a lesson that is not one is read with an error of one line that says where', () => {
    const demo = changed((lesson) => {
        lesson.segments[1].say = 'short';
        lesson.title = '';
    });
    expect(() => readLesson(course(demo.env), ID)).toThrow(/^lessons\/01-01-an-order\.json: title: [^\n]+$/);
});

test('a course file that cannot be read does not stop the check of a lesson', () => {
    const demo = copyDemo();
    writeFileSync(join(demo.dir, 'course.json'), '{"name": 7}');
    expect(checkLesson(course(demo.env), ID)).toEqual({ errors: [], warnings: [] });
    writeFileSync(join(demo.dir, 'course.json'), 'not JSON');
    expect(checkLesson(course(demo.env), ID)).toEqual({ errors: [], warnings: [] });
});

test('a file whose lines end the way of Windows is drawn and measured as its lines are, and an ending in capitals is known', async () => {
    const wide = `const wide = '${'w'.repeat(152)}';`;
    const demo = copyDemo();
    writeFileSync(join(demo.target, 'src/WIDE.JS'), `const one = 1;\r\n${wide}\r\n`);
    const c = course(
        changed((lesson) => (lesson.segments[1].scene = { type: 'code', file: 'src/WIDE.JS', lines: [1, 2] }), ID, demo)
            .env,
    );
    // As wide as a panel takes: one character more, such as the end of a line counted with it, would not fit.
    expect(wide.length).toBe(168);
    expect(checkLesson(c, ID).errors).toEqual([]);
    const { lines } = (await prepareDraft(c, ID)).code['src/WIDE.JS'];
    expect(lines.map((line) => line.map((token) => token.text).join(''))).toEqual(['const one = 1;', wide]);
    expect(lines[0].find((token) => token.text.trim() === 'const')?.kind).toBe('keyword');
});

test('an outline, a line taken apart and a picture are held to the target', () => {
    const shown = (scene: object) => {
        const demo = changed((l) => Object.assign(l.segments[1], { scene, general: true }));
        writeFileSync(join(demo.target, 'docs/not-a-picture.png'), 'text');
        return checkLesson(course(demo.env), ID).errors;
    };
    const outline = (last: number) => ({
        type: 'outline',
        file: 'src/orders/create.js',
        parts: [
            { name: 'What it needs', lines: [1, 3] },
            { name: 'The rest', lines: [5, last] },
        ],
    });
    expect(shown(outline(13))).toEqual([]);
    expect(shown(outline(14))).toEqual(['segment 2: lines 5 to 14 are not inside src/orders/create.js, which has 13']);
    const { example } = KINDS.anatomy.meta;
    expect(shown(example)).toEqual([]);
    expect(shown({ ...example, file: 'src/app.js' })).toEqual([
        'segment 2: src/app.js has no line with the text that is taken apart',
    ]);
    const picture = (file: string) => ({ type: 'picture', file, shows: 'The shop' });
    expect(shown(picture('docs/shop.svg'))).toEqual([]);
    expect(shown(picture('docs/gone.svg'))).toEqual(['segment 2: docs/gone.svg is not in the target']);
    expect(shown(picture('docs/not-a-picture.png'))).toEqual([
        'segment 2: docs/not-a-picture.png cannot be read as a picture',
    ]);
});

test('the words at which a part lights are in what is said, in order, for all of the parts or for none', () => {
    const wrong = (say: string, ...said: (string | undefined)[]) => {
        const parts = [
            { name: 'What it needs', lines: [1, 3], said: said[0] },
            { name: 'The rest', lines: [5, 13], said: said[1] },
        ];
        return checkLesson(
            course(
                changed((l) =>
                    Object.assign(l.segments[1], {
                        say,
                        scene: { type: 'outline', file: 'src/orders/create.js', parts },
                        general: true,
                    }),
                ).env,
            ),
            ID,
        ).errors;
    };
    const SAY = 'First comes what it needs, and then all the rest of it.';
    expect(wrong(SAY, 'what it needs', 'the rest')).toEqual([]);
    const { example } = KINDS.picture.meta;
    const both = { ...example, at: 1, spots: [{ x: 50, y: 50, label: 'here', said: 'First' }] };
    expect(
        checkLesson(
            course(changed((l) => Object.assign(l.segments[1], { say: SAY, scene: both, general: true })).env),
            ID,
        ).errors,
    ).toEqual(['segment 2: give "at" or "said", not both']);
    expect(wrong(SAY, 'what it needs')).toEqual(['segment 2: give "said" to every one of them or to none']);
    expect(wrong(SAY, 'the rest', 'what it needs')).toEqual([
        'segment 2: "what it needs" is not in what is said, after the words before it',
    ]);
});

test('a call that is gone into, a file that code turns into and a marked folder are held to the target', () => {
    const shown = (scene: object) =>
        checkLesson(course(changed((l) => Object.assign(l.segments[1], { scene, general: true })).env), ID).errors;
    const { dive, morph, heatmap } = KINDS;
    expect(shown(dive.meta.example)).toEqual([]);
    expect(shown({ ...dive.meta.example, call: 'orders.gone(' })).toEqual([
        'segment 2: "orders.gone(" is not on lines 10 to 12 of src/orders/create.js',
    ]);
    expect(shown({ type: 'morph', title: 'Steps', file: 'src/gone.js', code: ['a'] })).toEqual([
        'segment 2: src/gone.js is not in the target',
    ]);
    expect(shown({ ...morph.meta.example, lines: [5, 14] })).toEqual([
        'segment 2: lines 5 to 14 are not inside src/orders/create.js, which has 13',
    ]);
    expect(shown({ ...heatmap.meta.example, marks: [{ path: 'src/gone', label: 'gone' }] })).toEqual([
        'segment 2: src/gone is not in the target',
    ]);
});

test('a heat map that would show nothing, or a mark the map has no tile for, is a warning', () => {
    const warned = (scene: object) => {
        const { errors, warnings } = checkLesson(
            course(changed((l) => Object.assign(l.segments[1], { scene, general: true })).env),
            ID,
        );
        expect(errors).toEqual([]);
        return warnings;
    };
    const mark = (path: string) => [{ path, label: 'here' }];
    expect(warned({ type: 'heatmap', folder: 'src/orders/', marks: mark('./src/orders/create.js') })).toEqual([]);
    expect(warned({ type: 'heatmap', folder: 'docs' })).toEqual([
        'segment 2: the heat map is empty: docs is not a folder with code in it',
    ]);
    expect(warned({ type: 'heatmap', folder: 'src/app.js' })).toEqual([
        'segment 2: the heat map is empty: src/app.js is not a folder with code in it',
    ]);
    expect(warned({ type: 'heatmap', marks: mark('package.json') })).toEqual([
        'segment 2: the heat map has no tile for package.json: it holds only code, not data or documents',
    ]);
});

test('the tool counts the commits of a history and of a heat map itself, and a moment names a commit that touched the path on its day', async () => {
    const demo = copyDemo();
    const git = (day: string, ...args: string[]) => {
        const who = {
            GIT_AUTHOR_NAME: 'a',
            GIT_AUTHOR_EMAIL: 'a@example.com',
            GIT_COMMITTER_NAME: 'a',
            GIT_COMMITTER_EMAIL: 'a@example.com',
        };
        const time = `${day}T12:00:00Z`;
        const env = { PATH: process.env.PATH, HOME: demo.dir, ...who, GIT_AUTHOR_DATE: time, GIT_COMMITTER_DATE: time };
        return execFileSync('git', ['-C', demo.target, ...args], {
            env: env as unknown as NodeJS.ProcessEnv,
            encoding: 'utf8',
        }).trim();
    };
    git('2025-01-01', 'init', '-q');
    git('2025-01-01', 'add', '.');
    git('2025-01-01', 'commit', '-qm', 'one');
    writeFileSync(join(demo.target, 'src/orders/more.js'), 'export const more = 1;\n');
    git('2025-03-01', 'add', '.');
    git('2025-03-01', 'commit', '-qm', 'two');
    const [two, one] = git('2025-03-01', 'log', '--format=%h').split('\n');
    const checked = (path: string, ...moments: [string, string?][]) => {
        const scene = {
            type: 'history',
            path,
            moments: moments.map(([day, commit]) => ({ day, commit, label: 'A change' })),
        };
        changed((l) => Object.assign(l.segments[1], { scene, evidence: undefined, general: undefined }), ID, demo);
        return checkLesson(course(demo.env), ID).errors;
    };
    expect(checked('src/orders', ['2025-01-01', one])[0]).toContain('segment 2: scene.moments');
    expect(checked('src/payments.js', ['2025-01-01', one], ['2025-03-01', two])).toEqual([
        `segment 2: no commit ${two} touched src/payments.js`,
    ]);
    expect(checked('src/orders', ['2025-01-01', one], ['2025-03-02', two])).toEqual([
        `segment 2: the commit ${two} is of 2025-03-01, not of 2025-03-02`,
    ]);
    expect(checked('src/orders', ['2025-01-01'], ['2025-03-01', two])[0]).toContain('names no commit');
    expect(checked('src/orders', ['2025-01-01', one], ['2025-03-01', two])).toEqual([]);
    const { histories } = await prepareDraft(course(demo.env), ID);
    expect(histories?.['src/orders']).toEqual({
        from: '2025-01-01',
        to: '2025-03-01',
        whole: true,
        counts: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    });
    const { files, commits, groups } = measureCodeTiles(demo.target);
    expect([files, commits, groups.map(({ path }) => path)]).toEqual([7, 2, ['src']]);
    const changes = Object.fromEntries(groups[0].tiles.map((tile) => [tile.path, tile.changes]));
    expect([changes['src/orders/more.js'], changes['src/payments.js']]).toEqual([1, 1]);
    expect(measureCodeTiles(demo.target, 'src/orders').files).toBe(3);
});

test('of a target with very many files the map keeps the largest apart and puts the smallest together, and loses none', () => {
    const { target, env } = copyDemo();
    for (let folder = 1; folder <= 20; folder++)
        for (let file = 1; file <= 20; file++) {
            mkdirSync(join(target, `many/f${folder}`), { recursive: true });
            writeFileSync(join(target, `many/f${folder}/a${file}.js`), '// line\n'.repeat(folder * file));
        }
    const { files, groups } = measureCodeTiles(course(env).target, 'many');
    expect(files).toBe(400);
    expect(groups).toHaveLength(14);
    expect(groups.map(({ path }) => path)).toContain('many/…');
    const tiles = groups.flatMap((group) => group.tiles);
    expect(tiles.length).toBeLessThanOrEqual(110 + 14);
    expect(tiles.length).toBeGreaterThan(80);
    expect(tiles.reduce((sum, { size }) => sum + size, 0)).toBe(210 * 210 * '// line\n'.length);
});

test('a lesson that takes for known what only a later one teaches is a warning of the check of the course', () => {
    const { dir, env } = copyDemo();
    const programme = JSON.parse(readFileSync(join(dir, 'programme.json'), 'utf8'));
    const [first] = programme.modules[0].lessons;
    const last = programme.modules.at(-1).lessons.at(-1);
    first.needs = ['the ledger'];
    last.teaches = ['the ledger'];
    first.outline = {
        ...(first.outline ?? { points: ['One'], scenes: ['code'] }),
        shows: [{ file: 'src/payments.js', lines: [3, 400] }],
    };
    writeFileSync(join(dir, 'programme.json'), JSON.stringify(programme));
    const { errors, warnings } = checkCourse(course(env));
    expect(warnings).toContain(
        `programme.json: ${first.id} needs "the ledger", which only ${last.id} teaches, after it`,
    );
    expect(errors).toContain(
        `programme.json: ${first.id}: outline.shows.0: lines 3 to 400 are not inside src/payments.js, which has 7`,
    );
});

test('a lesson has at most two different drawings, and one that goes on is one', () => {
    const drawn = (...titles: string[]) => {
        const demo = changed((l) => {
            for (const title of titles)
                l.segments.splice(1, 0, {
                    say: 'The lid stands open, and the angle is thirty five degrees.',
                    general: true,
                    scene: { ...KINDS.sketch.meta.example, title },
                });
        });
        return checkLesson(course(demo.env), ID).errors;
    };
    expect(drawn('one', 'one', 'one', 'two')).toEqual([]);
    expect(drawn('one', 'two', 'three')).toEqual([
        '3 different sketches: a lesson has at most 2; show the rest with another kind',
    ]);
});
