// What the schemas of the scenes refuse, beside the limits each test of a scene holds its own kind to.
import { expect, test } from 'vitest';
import { KINDS, Scene } from '../engine/scenes/schemas.ts';

const { table, http, flow, schema, journey, title, zoom, branch, diff, spot, fill, order, match, quiz, predict } =
    KINDS;
/** What a schema says against a scene, each as "where: what". */
const said = (
    kind: { schema: { safeParse(scene: unknown): { error?: { issues: { path: PropertyKey[]; message: string }[] } } } },
    scene: unknown,
) => (kind.schema.safeParse(scene).error?.issues ?? []).map((issue) => `${issue.path.join('.')}: ${issue.message}`);

test('a table is held to a cell for every column and to marks on rows it has, and at least one of them', () => {
    const example = table.meta.example;
    expect(said(table, example)).toEqual([]);
    expect(said(table, { ...example, rows: [example.rows[0], ['422', 'Cannot be carried out']] })).toEqual([
        'rows: every row needs a cell for every column',
    ]);
    expect(said(table, { ...example, mark: [3] })).toEqual(['mark: a marked row is not in the table']);
    expect(said(table, { ...example, mark: [] })).toHaveLength(1);
    expect(said(table, { ...example, mark: undefined })).toEqual([]);
});

test('a title has a heading with something in it, or none', () => {
    expect(said(title, { ...title.meta.example, heading: '' })).toHaveLength(1);
    expect(said(title, { ...title.meta.example, heading: 'An order' })).toEqual([]);
});

test('the body of a request or a response is held to the lines and the width of its panel', () => {
    const body = (text: string) => said(http, { ...http.meta.example, response: { status: 200, body: text } });
    expect(body(Array.from({ length: 10 }, () => 'b'.repeat(54)).join('\n'))).toEqual([]);
    expect(body(Array.from({ length: 11 }, () => 'b').join('\n'))).toEqual([
        'response.body: at most 10 lines of at most 54 characters',
    ]);
    expect(body('b'.repeat(55))).toEqual(['response.body: at most 10 lines of at most 54 characters']);
});

test('a text in the monospace font is held to its width on the stage: a wide character takes the room of two', () => {
    const { terminal, trace } = KINDS;
    const wide = (count: number) => '字'.repeat(count);
    const header = (text: string) =>
        said(http, { ...http.meta.example, request: { method: 'GET', path: '/', headers: [text] } });
    expect(header(wide(27))).toEqual([]);
    expect(header(wide(28))).toEqual([
        'request.headers.0: at most 54 characters, a wide one (East Asian, a picture) counted as two',
    ]);
    expect(said(http, { ...http.meta.example, response: { status: 200, body: wide(28) } })).toEqual([
        'response.body: at most 10 lines of at most 54 characters',
    ]);
    expect(said(terminal, { ...terminal.meta.example, output: [wide(50)] })).toEqual([]);
    expect(said(terminal, { ...terminal.meta.example, output: [wide(51)] })).toHaveLength(1);
    expect(said(terminal, { ...terminal.meta.example, command: `echo ${wide(43)}` })).toHaveLength(1);
    const stop = (name: string, value: string) =>
        said(journey, {
            ...journey.meta.example,
            at: 1,
            stops: [
                { name: 'A', fields: [{ name, value }] },
                { name: 'B', fields: [{ name: 'b', value: '' }] },
            ],
        });
    expect(stop(wide(9), wide(13))).toEqual([]);
    expect(stop(wide(10), wide(14))).toHaveLength(2);
    const field = (name: string, type: string) =>
        said(schema, {
            type: 'schema',
            tables: [
                { id: 'a', name: 'a', fields: [{ name, type }] },
                { id: 'b', name: 'b', fields: [{ name: 'b' }] },
            ],
        });
    expect(field(wide(8), wide(6))).toEqual([]);
    expect(field(wide(9), wide(7))).toHaveLength(2);
    const value = (name: string, text: string) =>
        said(trace, {
            ...trace.meta.example,
            steps: [
                { line: 6, values: { [name]: text } },
                { line: 7, values: {} },
            ],
            at: 1,
        });
    expect(value(wide(6), wide(14))).toEqual([]);
    expect(value(wide(7), 'x')).toHaveLength(1);
    expect(value('x', wide(15))).toHaveLength(1);
    const { cells, stack, anatomy } = KINDS;
    expect(said(cells, { ...cells.meta.example, cells: [wide(4), 'a', 'b'] })).toEqual([]);
    expect(said(cells, { ...cells.meta.example, cells: [wide(5), 'a', 'b'] })).toHaveLength(1);
    const frame = (name: string) => said(stack, { type: 'stack', frames: [{ name }, { name: 'b' }], at: 1 });
    expect([frame(wide(15)), frame(wide(16)).length]).toEqual([[], 1]);
    const piece = (text: string) =>
        said(anatomy, {
            type: 'anatomy',
            text: `${text} = b`,
            parts: [
                { piece: text, means: 'a' },
                { piece: 'b', means: 'b' },
            ],
        });
    expect([piece(wide(20)), piece(wide(21)).length]).toEqual([[], 1]);
    const { align, template, hierarchy } = KINDS;
    const aligned = (count: number) =>
        said(align, {
            type: 'align',
            layers: ['a', 'b'],
            columns: Array.from({ length: count }, () => [wide(5), 'a']),
        });
    expect([aligned(4), aligned(5)]).toEqual([[], ['columns: 50 characters wide: at most 44 fit']]);
    const filled = (value: string) =>
        said(template, { type: 'template', template: `${'a'.repeat(50)}{{b}}`, fill: { b: value } });
    expect([filled(wide(25)), filled(wide(26))]).toEqual([[], ['fill: the result is longer than 100 characters']]);
    const node = (label: string, note: string) =>
        said(hierarchy, {
            type: 'hierarchy',
            title: 'T',
            nodes: [
                { id: 'a', label, note },
                { id: 'b', label: 'b' },
            ],
        });
    expect([node(wide(8), wide(10)), node(wide(9), wide(11)).length]).toEqual([[], 2]);
});

test('an arrow of a flow leads from one node to another', () => {
    const example = flow.meta.example;
    expect(said(flow, { ...example, arrows: [{ from: 'carts', to: 'carts' }] })).toEqual([
        'arrows.0.to: an arrow leads from a node to another',
    ]);
    expect(said(flow, { ...example, arrows: [{ from: 'carts', to: 'orders' }] })).toEqual([]);
});

test('a relation starts from a field, and a table or a stop names a field once', () => {
    const example = schema.meta.example;
    expect(said(schema, example)).toEqual([]);
    expect(said(schema, { ...example, relations: [{ from: 'order', to: 'cart.userId' }] })).toEqual([
        'relations.0.from: the field that points: "table.field"',
    ]);
    expect(said(schema, { ...example, relations: [{ from: 'order.userId', to: 'cart' }] })).toEqual([]);
    const twice = [{ name: 'userId' }, { name: 'items' }, { name: 'userId' }];
    expect(
        said(schema, { ...example, tables: [{ ...example.tables[0], fields: twice }, ...example.tables.slice(1)] }),
    ).toEqual(['tables.0.fields.2.name: "userId" is used twice']);
    const stops = [
        {
            name: 'The request',
            fields: [
                { name: 'id', value: '1' },
                { name: 'id', value: '2' },
            ],
        },
        ...journey.meta.example.stops.slice(1),
    ];
    expect(said(journey, { ...journey.meta.example, stops })).toEqual(['stops.0.fields.1.name: "id" is used twice']);
    expect(said(journey, journey.meta.example)).toEqual([]);
});

/** Every copy of a value with one of the lists in it emptied. */
function emptied(value: unknown): unknown[] {
    if (Array.isArray(value))
        return [[], ...value.flatMap((item, index) => emptied(item).map((less) => value.with(index, less)))];
    if (value === null || typeof value !== 'object') return [];
    return Object.entries(value).flatMap(([key, inner]) => emptied(inner).map((less) => ({ ...value, [key]: less })));
}

test.each(Object.entries(KINDS))(
    'the scene %s with a list of it emptied is refused or read, and never breaks the check',
    (_kind, { meta }) => {
        for (const scene of emptied(meta.example))
            expect(() => Scene.safeParse(scene), JSON.stringify(scene)).not.toThrow();
    },
);

test('a zoom without levels and a branch without cases are refused', () => {
    expect(zoom.schema.safeParse({ ...zoom.meta.example, levels: [] }).success).toBe(false);
    expect(branch.schema.safeParse({ ...branch.meta.example, cases: [] }).success).toBe(false);
});

test('a line that stood in a file before is held to the width of the panel as it is drawn, a tab as four spaces', () => {
    expect(said(diff, { ...diff.meta.example, before: [`${'\t'.repeat(30)}${'x'.repeat(48)}`] })).toEqual([]);
    expect(said(diff, { ...diff.meta.example, before: [`${'\t'.repeat(30)}${'x'.repeat(49)}`] })).toEqual([
        'before.0: at most 168 characters wide, a tab counted as four',
    ]);
});

test('a spot scene has right lines inside its excerpt, three at most, and at least two lines that are not right', () => {
    const lines = (excerpt: [number, number], answer: [number, number]) =>
        said(spot, { ...spot.meta.example, lines: excerpt, answer });
    expect(lines([5, 13], [7, 9])).toEqual([]);
    expect(lines([5, 13], [4, 5])).toEqual(['answer: the right lines are not inside the excerpt, lines 5 to 13']);
    expect(lines([5, 13], [13, 14])).toEqual(['answer: the right lines are not inside the excerpt, lines 5 to 13']);
    expect(lines([5, 13], [8, 7])).toEqual(['answer: the right lines are not inside the excerpt, lines 5 to 13']);
    expect(lines([5, 13], [7, 10])).toEqual(['answer: at most three lines are right: ask about less']);
    expect(lines([5, 7], [5, 6])).toEqual([
        'answer: the excerpt needs at least two lines that are not right, or there is nothing to find',
    ]);
    expect(lines([5, 7], [6, 6])).toEqual([]);
});

test('the gap of a fill scene is in a lit line, its answer is one of its options, and an option is one piece of code that is there once', () => {
    const example = fill.meta.example;
    const piece = 'a piece of code on one line, with no space at either end';
    expect(said(fill, example)).toEqual([]);
    expect(said(fill, { ...example, line: 14 })).toEqual(['line: outside the lit lines 5 to 13']);
    expect(said(fill, { ...example, answer: 4 })).toEqual(['answer: the answer is not one of the options']);
    expect(said(fill, { ...example, options: ['carts.find', 'payments.charge', 'carts.find'] })).toEqual([
        'options: two options are the same',
    ]);
    expect(said(fill, { ...example, options: ['a b', 'x'] })).toEqual([]);
    // A tab is drawn wider than the one character the gap keeps for it.
    for (const wrong of [' x', 'x ', 'a\nb', 'a\tb', '\t'])
        expect(said(fill, { ...example, options: [wrong, 'x'] }), JSON.stringify(wrong)).toEqual([
            `options.0: ${piece}`,
        ]);
});

test('the steps of an order and either side of a match are each there once', () => {
    expect(said(order, order.meta.example)).toEqual([]);
    expect(said(order, { ...order.meta.example, steps: ['Find the cart', 'Charge', 'Find the cart'] })).toEqual([
        'steps: two steps are the same',
    ]);
    const [first, second, third] = match.meta.example.pairs;
    expect(said(match, match.meta.example)).toEqual([]);
    expect(said(match, { ...match.meta.example, pairs: [first, second, { ...third, left: first.left }] })).toEqual([
        `pairs.2.left: "${first.left}" is used twice`,
    ]);
    expect(said(match, { ...match.meta.example, pairs: [first, { ...second, right: first.right }, third] })).toEqual([
        `pairs.1.right: "${first.right}" is used twice`,
    ]);
});

test('the answer of a quiz or a prediction is one of its options, and no option is there twice', () => {
    expect(said(quiz, quiz.meta.example)).toEqual([]);
    expect(said(quiz, { ...quiz.meta.example, answer: 4 })).toEqual(['answer: the answer is not one of the options']);
    expect(said(quiz, { ...quiz.meta.example, options: ['An error', 'An order', 'An error'] })).toEqual([
        'options: two options are the same',
    ]);
    expect(said(predict, predict.meta.example)).toEqual([]);
    expect(said(predict, { ...predict.meta.example, answer: 4 })).toEqual([
        'answer: the answer is not one of the outcomes',
    ]);
    expect(
        said(predict, { ...predict.meta.example, outcomes: ['A total of 15', 'A total of 18', 'A total of 15'] }),
    ).toEqual(['outcomes: two outcomes are the same']);
});

test('two cases of a branch do not end at nodes of one name: the viewer chooses between the names', () => {
    const example = branch.meta.example;
    expect(said(branch, example)).toEqual([]);
    const nodes = example.nodes.map((node) => (node.id === 'done' ? { ...node, label: 'Answer 422' } : node));
    expect(said(branch, { ...example, nodes })).toEqual([
        'cases.1.path.4: another case ends at a node called "Answer 422" too',
    ]);
});

test('a link is a whole address of a page that is not a secret: no other protocol, no name and password in it', () => {
    const { links } = KINDS;
    const url = (address: string) => said(links, { type: 'links', links: [{ title: 'A page', url: address }] });
    expect(url('https://example.org/a?b=c#d')).toEqual([]);
    for (const wrong of ['http://example.org', 'javascript:alert(1)', 'file:///etc/passwd', 'example.org', '/a'])
        expect(url(wrong), wrong).toContain('links.0.url: a whole address that begins with https://');
    expect(url('https://me:word@example.org/')).toEqual(['links.0.url: an address without a name or a password in it']);
});

test('the pieces of a line stand in it one after another, and far enough apart for a mark under each', () => {
    const { anatomy } = KINDS;
    const pieces = (...parts: string[]) =>
        said(anatomy, {
            type: 'anatomy',
            text: 'git log -n 5 --oneline',
            parts: parts.map((piece) => ({ piece, means: 'It.' })),
        });
    expect(pieces('log', '-n 5', '--oneline')).toEqual([]);
    expect(pieces('-n 5', 'log')).toEqual([
        'parts.1.piece: this piece does not stand in the text after the piece before it',
    ]);
    expect(pieces('n', 'e')).toEqual([]);
    expect(pieces('l', 'o')).toEqual(['parts.1.piece: too close to the piece before it: take them as one']);
});

test('the parts of an outline go down the file, and the spans of a lane go on in time', () => {
    const { outline, lanes, cells } = KINDS;
    const parts = (...lines: [number, number][]) =>
        said(outline, { type: 'outline', file: 'a.js', parts: lines.map((each) => ({ name: 'A', lines: each })) });
    expect(parts([1, 4], [5, 9])).toEqual([]);
    expect(parts([1, 5], [5, 9])).toEqual(['parts.1.lines: it begins before the part above it ends']);
    expect(parts([4, 1], [5, 9])).toEqual(['parts.0.lines: the last line is before the first']);
    const spans = (...each: object[]) =>
        said(lanes, {
            type: 'lanes',
            lanes: [
                { name: 'a', spans: each },
                { name: 'b', spans: [{ from: 0, to: 100 }] },
            ],
        });
    expect(spans({ from: 0, to: 10 }, { from: 10, to: 20 })).toEqual([]);
    expect(spans({ from: 0, to: 10 }, { from: 5, to: 20 })).toEqual([
        'lanes.0.spans.1: it begins before the span before it ends: what overlaps goes on another lane',
    ]);
    expect(spans({ from: 0, to: 2, label: 'far too long' })).toEqual([
        'lanes.0.spans.0.label: "far too long" is 124 pixels wide and has 5: shorten it',
    ]);
    expect(
        said(cells, { type: 'cells', title: 'A', cells: ['a'], first: 5, lit: [5], marks: [{ name: 'i', at: 6 }] }),
    ).toEqual(['marks.0.at: there is no such place']);
});

test('a text that is one row of a picture has no break in it, and a tab in it is drawn as four spaces', () => {
    const { terminal, morph } = KINDS;
    const output = (line: string) => ({ ...terminal.meta.example, output: [line] });
    expect(said(terminal, output('one\ntwo'))).toEqual(['output.0: one line, without a break in it']);
    expect(said(terminal, output('one\r'))).toHaveLength(1);
    expect(terminal.schema.parse(output('ok\tshop')).output).toEqual(['ok    shop']);
    const response = { status: 200, body: '{\n\t"id": 1\n}' };
    expect(http.schema.parse({ ...http.meta.example, response }).response.body).toBe('{\n    "id": 1\n}');
    expect(said(diff, { ...diff.meta.example, before: ['one\ntwo'] })).toEqual([
        'before.0: one line, without a break in it',
    ]);
    const code = (...lines: string[]) => said(morph, { type: 'morph', title: 'A', file: 'a.js', code: lines });
    expect(code('one', '\ttwo', '')).toEqual([]);
    expect(code('one\ntwo')).toEqual(['code.0: one line, without a break in it']);
    expect(code('x'.repeat(169))).toEqual(['code.0: at most 168 characters wide, a tab counted as four']);
});

test('a morph shows either code or lines, and no more of them than fit', () => {
    const { morph } = KINDS;
    const step = (more: object) => said(morph, { type: 'morph', title: 'A', file: 'a.js', ...more });
    expect(step({})).toEqual(['code: give either "code" or "lines"']);
    expect(step({ code: ['a'], lines: [1, 2] })).toEqual(['code: give either "code" or "lines"']);
    expect(step({ lines: [1, 12] })).toEqual([]);
    expect(step({ lines: [1, 13] })).toEqual(['lines: at most 12 lines']);
});

test('a heat map marks what is in its folder, however the path is written, and the place it is at is one of its marks', () => {
    const { heatmap } = KINDS;
    const marked = (folder: string | undefined, path: string, at?: number) => ({
        type: 'heatmap',
        folder,
        marks: [{ path, label: 'A' }],
        at,
    });
    expect(said(heatmap, marked('src/orders', 'src/orders/create.js'))).toEqual([]);
    expect(said(heatmap, marked('src/orders', 'src/carts.js'))).toEqual(['marks.0.path: it is not in src/orders']);
    expect(said(heatmap, marked(undefined, 'src', 2))).toEqual(['at: there is no such mark']);
    expect(heatmap.schema.parse(marked('./src/orders/', 'src/orders//'))).toMatchObject({
        folder: 'src/orders',
        marks: [{ path: 'src/orders' }],
    });
    expect(heatmap.schema.parse(marked('.', 'src'))).toMatchObject({ folder: '' });
});

test('the moments of a history go on in time, over more than one day, each with a whole hash', () => {
    const { history } = KINDS;
    const days = (...each: string[]) =>
        said(history, { type: 'history', path: 'a', moments: each.map((day) => ({ day, label: 'A' })) });
    expect(days('2025-01-01', '2025-01-01', '2025-01-02')).toEqual([]);
    expect(days('2025-01-02', '2025-01-01')).toEqual(['moments.1.day: it is before the moment before it']);
    expect(days('2025-01-01', '2025-01-01')).toEqual(['moments: all of them are on one day']);
    const [first, ...rest] = history.meta.example.moments;
    expect(said(history, { ...history.meta.example, moments: [{ ...first, commit: 'abc' }, ...rest] })).toEqual([
        'moments.0.commit: the hash of a commit, at least 7 characters',
    ]);
    expect(said(history, { ...history.meta.example, at: 4 })).toEqual(['at: there is no such moment']);
});

test('a picture is a file a browser can draw, with its places inside it, and a cycle is at one of its steps', () => {
    const { picture, cycle } = KINDS;
    const file = 'file: a picture: .png, .jpg, .jpeg, .gif, .webp, .svg';
    expect(said(picture, { ...picture.meta.example, file: 'docs/shop.pdf' })).toEqual([file]);
    expect(said(picture, { ...picture.meta.example, file: 'docs/SHOP.PNG' })).toEqual([]);
    expect(said(picture, { ...picture.meta.example, spots: [{ x: 4, y: 96, label: 'A' }] })).toHaveLength(2);
    expect(said(picture, { ...picture.meta.example, at: 3 })).toEqual(['at: there is no such place']);
    expect(said(cycle, { ...cycle.meta.example, at: 5 })).toEqual(['at: there is no such step']);
    expect(said(cycle, { ...cycle.meta.example, steps: cycle.meta.example.steps.slice(0, 2) })).toHaveLength(1);
});

test('an explore scene refuses a graph too large for the room above its text, and a walk refuses what a trace refuses', () => {
    const refused = (kind: 'explore' | 'walk', scene: unknown) => KINDS[kind].schema.safeParse(scene).success === false;
    const explore = KINDS.explore.meta.example;
    expect(refused('explore', { ...explore, arrows: [{ from: 'handler', to: 'nowhere' }] })).toBe(true);
    // Six boxes in a chain with named arrows can be read in the whole room of a flow, and not in the room above the text.
    const chain = Array.from({ length: 6 }, (_, index) => ({ id: `n${index}`, label: 'A part', text: 'What it is.' }));
    const links = chain.slice(1).map((node, index) => ({ from: `n${index}`, to: node.id, label: 'calls it at once' }));
    expect(refused('explore', { type: 'explore', nodes: chain, arrows: links })).toBe(true);
    expect(
        KINDS.flow.schema.safeParse({ type: 'flow', nodes: chain.map(({ text, ...box }) => box), arrows: links })
            .success,
    ).toBe(true);
    const walk = KINDS.walk.meta.example;
    expect(refused('walk', { ...walk, steps: [...walk.steps, { line: 13, values: {} }] })).toBe(true);
    expect(refused('walk', { ...walk, steps: walk.steps.slice(0, 2) })).toBe(true);
});

test('a branch refuses a way that follows no arrow, cases that start apart or end together, and a case that is not there', () => {
    const example = KINDS.branch.meta.example;
    const issues = (change: object) =>
        KINDS.branch.schema.safeParse({ ...example, ...change }).error?.issues.map((issue) => issue.message) ?? [];
    const [empty, items] = example.cases;
    expect(issues({})).toEqual([]);
    expect(issues({ cases: [{ ...empty, path: ['find', 'refuse'] }, items] })).toEqual([
        'no arrow leads from "find" to "refuse"',
    ]);
    expect(issues({ cases: [empty, { ...items, path: ['check', 'create', 'charge', 'done'] }] })).toEqual([
        'every case starts at the same node, "find"',
    ]);
    expect(issues({ cases: [empty, { ...items, path: ['find', 'check', 'refuse'] }] })).toEqual([
        '"refuse" is where another case ends too',
    ]);
    expect(issues({ cases: [empty, { ...items, path: ['find', 'nowhere'] }] })).toContain('there is no node "nowhere"');
    expect(issues({ asks: 3 })).toEqual(['there are 2 cases']);
});

test('a diff refuses more lines than fit', () => {
    const example = KINDS.diff.meta.example;
    expect(KINDS.diff.schema.safeParse({ ...example, lines: [1, 9] }).success).toBe(false);
    expect(KINDS.diff.schema.safeParse({ ...example, before: ['a'.repeat(121)] }).success).toBe(false);
    expect(KINDS.diff.schema.safeParse({ ...example, before: [] }).success).toBe(true);
});

test('a trace refuses a step outside its lines, a step that is not there, and more variables than fit', () => {
    const example = KINDS.trace.meta.example;
    const refused = (scene: unknown) => KINDS.trace.schema.safeParse(scene).success === false;
    expect(refused({ ...example, at: 9 })).toBe(true);
    expect(refused({ ...example, steps: [...example.steps, { line: 13, values: {} }] })).toBe(true);
    const names = Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((name) => [name, '1']));
    expect(refused({ ...example, steps: [example.steps[0], { line: 7, values: names }] })).toBe(true);
});

test('the kinds that count refuse what does not add up', () => {
    const { plot, pileup, runs, copies } = KINDS;
    const [curve] = plot.meta.example.curves;
    expect(
        said(plot, {
            ...plot.meta.example,
            curves: [
                {
                    ...curve,
                    points: [
                        [0, 0],
                        [2, 1],
                        [1, 2],
                    ],
                },
            ],
        }),
    ).toEqual(['curves.0.points.2: x does not grow']);
    const falling = [
        { label: 'a', added: 1 },
        { label: 'b', added: 0, removed: 2 },
    ];
    expect(said(pileup, { ...pileup.meta.example, times: falling })).toEqual([
        'times.1: -1 would be there: from 0 to 24',
    ]);
    const [first] = runs.meta.example.runs;
    expect(said(runs, { ...runs.meta.example, runs: [first, { ...first, name: 'another' }] })).toEqual([
        'runs: the two never part',
    ]);
    expect(said(copies, { ...copies.meta.example, total: 2 })).toHaveLength(1);
});

test('the kinds that join one thing to another refuse an end that is not there', () => {
    const { holders, boundary, domino, screen, template, query } = KINDS;
    expect(said(holders, { ...holders.meta.example, holds: [{ from: 'cart', to: 'nobody' }] })).toHaveLength(1);
    const [way] = boundary.meta.example.ways;
    expect(
        said(boundary, { ...boundary.meta.example, ways: [{ ...way, stops: [...way.stops].reverse() }] }).length,
    ).toBeGreaterThan(0);
    expect(said(domino, { ...domino.meta.example, gone: 3 })).toHaveLength(1);
    expect(said(screen, { ...screen.meta.example, press: 'nothing' })).toHaveLength(1);
    expect(said(template, { ...template.meta.example, fill: { user: 'user 7' } })).toHaveLength(1);
    expect(said(query, { ...query.meta.example, takes: [9] }).length).toBeGreaterThan(0);
});

test('things and distances of a surface lie on it', () => {
    const { space } = KINDS;
    const [thing] = space.meta.example.things;
    const placed = (x: number, y: number) => said(space, { ...space.meta.example, things: [{ ...thing, x, y }] });
    // A thing may reach over the edge: only its middle is held to the ground.
    expect([placed(0, 80), placed(200, 0)]).toEqual([[], []]);
    expect(placed(260, 45)).toEqual(['things.0: its middle is not on the ground, which is 200 by 80']);
    expect(placed(20, -1)).toHaveLength(1);
    const gaps = [{ from: [20, 50], to: [50, 90], label: '30 cm' }];
    expect(said(space, { ...space.meta.example, gaps })).toEqual([
        'gaps.0.to: it is not on the ground, which is 200 by 80',
    ]);
});

test('pictures side by side have a name each, and no places on them', () => {
    const { picture } = KINDS;
    const { spots, at, ...plain } = picture.meta.example;
    const others = [{ file: 'docs/shop.svg', label: 'later' }];
    expect(said(picture, { ...plain, label: 'now', others })).toEqual([]);
    expect(said(picture, { ...plain, others })).toHaveLength(1);
    expect(said(picture, { ...plain, spots, label: 'now', others })).toHaveLength(1);
});

test('the kinds whose picture is worked out by the tool refuse what cannot be drawn', () => {
    const { viewport, align, wrap, ripple, matrix } = KINDS;
    expect(said(viewport, { ...viewport.meta.example, from: 6, at: 6 })).toEqual(['from: it goes past the end']);
    expect(said(viewport, { ...viewport.meta.example, at: 5 })).toEqual(['at: it is not seen there']);
    expect(said(align, { ...align.meta.example, columns: [['a', 'b'], ...align.meta.example.columns] })).toEqual([
        'columns.0: one text for every form',
    ]);
    expect(said(wrap, { ...wrap.meta.example, turns: 3 })).toEqual(['turns: there is no such layer']);
    const mixed = [...ripple.meta.example.told, { name: 'the log', hit: true }];
    expect(said(ripple, { ...ripple.meta.example, told: mixed })).toEqual(['told.3: all have values, or none has']);
    const [row] = matrix.meta.example.rows;
    expect(said(matrix, { ...matrix.meta.example, rows: [row, { name: 'short', cells: ['yes'] }] })).toEqual([
        'rows.1.cells: 4 columns need 4 cells',
    ]);
    expect(said(matrix, { ...matrix.meta.example, column: 5 })).toEqual(['column: there is no such column']);
});

test('cells are one row or several, and what is said about places is about places that are there', () => {
    const { cells } = KINDS;
    const rows = [
        { name: 'here', cells: ['1', '2', '3'] },
        { name: 'there', cells: ['1'] },
    ];
    const grid = { type: 'cells', title: 'Two copies', first: 1, rows };
    expect(
        said(cells, { ...grid, line: { after: 3, label: 'so far' }, groups: [{ name: 'both', from: 1, to: 2 }] }),
    ).toEqual([]);
    expect(said(cells, { ...grid, cells: ['1'] })).toEqual([': either `cells` or `rows`']);
    expect(said(cells, { type: 'cells', title: 'One', cells: ['1'], line: { after: 0, label: 'here' } })).toEqual([
        'line: only with `rows`',
    ]);
    expect(said(cells, { ...grid, line: { after: 4, label: 'so far' } })).toEqual([
        'line.after: there is no such place',
    ]);
    expect(said(cells, { ...grid, heads: ['a', 'b'] })).toEqual(['heads: 3 places need 3 names']);
    expect(
        said(cells, {
            ...grid,
            groups: [
                { name: 'one', from: 1, to: 2 },
                { name: 'two', from: 2, to: 3 },
            ],
        }),
    ).toHaveLength(1);
    // What fits a short row does not fit a long one.
    expect(said(cells, { ...grid, rows: [{ cells: Array.from({ length: 24 }, () => 'too long') }] })).toHaveLength(1);
});

test('a tree has every node under one that is there, never under itself, and is not wider than can be read', () => {
    const { hierarchy } = KINDS;
    const tree = (...nodes: [string, string?][]) =>
        said(hierarchy, {
            type: 'hierarchy',
            title: 'T',
            nodes: nodes.map(([id, under]) => ({ id, label: id, under })),
        });
    // Several tops are right: the parts of a tree before they are joined.
    expect(tree(['a'], ['b'], ['c', 'b'])).toEqual([]);
    expect(tree(['a'], ['b', 'x'])).toEqual(['nodes.1.under: there is no node "x"']);
    expect(tree(['a'], ['b', 'c'], ['c', 'b'])).toEqual(['nodes.1.under: it stands under itself']);
    expect(tree(['a'], ['b', 'a'], ['c', 'b'], ['d', 'c'], ['e', 'd'], ['f', 'e'])).toEqual([
        'nodes: more than 5 levels',
    ]);
    expect(
        tree(['a'], ...Array.from({ length: 19 }, (_, index): [string, string] => [`a-long-name-${index}`, 'a'])),
    ).toHaveLength(1);
});

test('a drawing keeps to its sheet, and no label lies on another', () => {
    const { sketch } = KINDS;
    const drawn = (...shapes: object[]) =>
        said(sketch, {
            ...sketch.meta.example,
            shapes: [
                { id: 'one', kind: 'dot', points: [[10, 50]] },
                ...shapes.map((shape, index) => ({ id: `s${index}`, ...shape })),
            ],
        });
    expect(drawn({ kind: 'text', points: [[80, 30]], label: 'here' })).toEqual([]);
    expect(drawn({ kind: 'text', points: [[80, 30]] })).toEqual(['shapes.1.label: a text needs its `label`']);
    expect(drawn({ kind: 'box', points: [[80, 30]] })).toEqual(['shapes.1.points: a box has 2 points']);
    // Its points lie on the sheet, and it does not.
    expect(
        drawn({
            kind: 'circle',
            points: [
                [10, 10],
                [30, 10],
            ],
        }),
    ).toEqual(['shapes.1.points: it goes over the edge of the sheet: 160 by 60']);
    expect(drawn({ kind: 'text', points: [[2, 30]], label: 'too near the edge' })).toEqual([
        'shapes.1.label: its label goes over the edge of the sheet',
    ]);
    expect(
        drawn({
            kind: 'box',
            points: [
                [80, 30],
                [84, 40],
            ],
            label: 'wider than it',
        }),
    ).toHaveLength(1);
    expect(
        drawn(
            { kind: 'text', points: [[80, 30]], label: 'here' },
            { kind: 'text', points: [[82, 31]], label: 'there' },
        ),
    ).toEqual(['shapes.2.label: its label lies on the label of "s0"']);
});

test('a box of a flow is in one frame at most, and only numbers are shaded', () => {
    const inside = (...nodes: string[][]) =>
        said(flow, {
            ...flow.meta.example,
            inside: nodes.map((each, index) => ({ name: `frame ${index}`, nodes: each })),
        });
    expect(inside(['carts', 'orders'], ['payments'])).toEqual([]);
    expect(inside(['carts', 'nobody'])).toHaveLength(1);
    expect(inside(['carts', 'orders'], ['orders'])).toHaveLength(2);
    const shaded = (...cells: string[]) =>
        said(KINDS.cells, { type: 'cells', title: 'T', rows: [{ cells }], shade: { from: 0, to: 1 } });
    expect(shaded('0.2', '', '1')).toEqual([]);
    expect(shaded('0.2', 'much')).toEqual(['shade: every value must be a number']);
});
