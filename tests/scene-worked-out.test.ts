// What the scenes that work out their own result say: a lesson gives the parts, and the picture must not be wrong about them.
import { expect, test } from 'vitest';
import { inAll } from '../engine/scenes/matrix/schema.ts';
import { merged } from '../engine/scenes/merge/schema.ts';
import { continued } from '../engine/scenes/parts/continued.ts';
import { arrange } from '../engine/scenes/parts/graph.ts';
import { isHit } from '../engine/scenes/ripple/schema.ts';
import { KINDS, Scene } from '../engine/scenes/schemas.ts';
import { onTheWay } from '../engine/scenes/sketch/drawing.ts';

test('an object put over another replaces what is inside a field, unless the merge goes all the way down', () => {
    const old = [
        { name: 'bears', value: '1' },
        {
            name: 'fish',
            inside: [
                { name: 'red', value: '2' },
                { name: 'blue', value: '5' },
            ],
        },
    ];
    const over = [
        { name: 'fish', inside: [{ name: 'red', value: '3' }] },
        { name: 'cats', value: '1' },
    ];
    const states = (deep?: true) =>
        merged(old, over, deep).map(({ name, value, state }) => `${name} ${value ?? '{}'} ${state}`);
    expect(states()).toEqual(['bears 1 stays', 'fish {} replaced', 'red 3 replaced', 'blue 5 lost', 'cats 1 new']);
    expect(states(true)).toEqual(['bears 1 stays', 'fish {} stays', 'red 3 replaced', 'blue 5 stays', 'cats 1 new']);
    // Of an object that is replaced, each field inside is held against the one of its name that was there.
    const inside = [
        { name: 'green', value: '7' },
        { name: 'blue', value: '5' },
    ];
    expect(merged(old, [{ name: 'fish', inside }]).map(({ name, state }) => `${name} ${state}`)).toEqual([
        'bears stays',
        'fish replaced',
        'green new',
        'blue stays',
        'red lost',
    ]);
    // What is put there again as it was has not changed.
    expect(merged(old, [old[0]]).every(({ state }) => state === 'stays')).toBe(true);
});

test('an arrow from a box to itself has room of its own: no name of another arrow lies on it', () => {
    const { nodes, links } = arrange({
        ids: ['f', 'c', 'l'],
        links: [
            { from: 'f', to: 'c', label: 'hears nothing' },
            { from: 'c', to: 'l', label: 'majority' },
            { from: 'c', to: 'c', label: 'no result' },
            { from: 'c', to: 'f', label: 'higher term' },
            { from: 'l', to: 'f', label: 'higher term' },
        ],
        shape: 'pill',
    });
    const own = links[2].label;
    if (!own) throw new Error('it has a name');
    for (const { label } of links.filter((_, index) => index !== 2))
        expect(label && (Math.abs(label.y - own.y) >= 30 || Math.abs(label.x - own.x) >= 140)).toBe(true);
    // The arrows beside it still end on the box, not in the room around it.
    const { x, y, width, height } = nodes.c;
    const [end] = links[0].points.slice(-1);
    expect(end.x).toBeGreaterThanOrEqual(x - 1);
    expect(end.x).toBeLessThanOrEqual(x + width + 1);
    expect(end.y).toBeGreaterThanOrEqual(y - 1);
    expect(end.y).toBeLessThanOrEqual(y + height + 1);
});

test('a column is common to all rows only when each says yes', () => {
    const rows = [
        { name: 'one', cells: ['yes', 'yes', 'no', 'yes'] },
        { name: 'two', cells: ['yes', 'no', 'no', 'own only'] },
    ];
    expect(inAll({ columns: ['a', 'b', 'c', 'd'], rows })).toEqual([0]);
});

test('a change reaches what has another value now, or what the lesson says it does', () => {
    expect([{ before: '1', now: '2' }, { before: '1', now: '1' }, { hit: true as const }, {}].map(isHit)).toEqual([
        true,
        false,
        true,
        false,
    ]);
});

test('a flow stays on the stage when only its values and what its arrows carry change', () => {
    const flow = (value: string, to: string, more = {}) =>
        Scene.parse({
            type: 'flow',
            nodes: ['a', 'b', 'c'].map((id) => ({ id, label: id, value })),
            arrows: [{ from: 'a', to, ...more }],
        });
    expect(continued(flow('2', 'b', { label: '3' }), flow('1', 'b'))).toBeDefined();
    expect(continued(flow('1', 'c'), flow('1', 'b'))).toBeUndefined();
});

test('aligned pieces stay on the stage when only the lit columns or the note change', () => {
    const { align } = KINDS;
    const before = Scene.parse(align.meta.example);
    expect(continued(Scene.parse({ ...align.meta.example, lit: [2], note: 'Another.' }), before)).toBe(before);
    expect(continued(Scene.parse({ ...align.meta.example, layers: ['a', 'b', 'c'] }), before)).toBeUndefined();
});

test('a frame of a flow holds its own boxes and touches no other', () => {
    const frames = [
        { name: 'one', nodes: ['a'] },
        { name: 'two', nodes: ['b', 'c'] },
    ];
    const links = [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
        { from: 'a', to: 'd' },
        { from: 'd', to: 'c' },
    ];
    const drawn = arrange({ ids: ['a', 'b', 'c', 'd'], links, shape: 'box', frames });
    for (const [index, frame] of drawn.frames.entries())
        for (const [id, box] of Object.entries(drawn.nodes)) {
            const apart =
                box.x >= frame.x + frame.width ||
                box.x + box.width <= frame.x ||
                box.y >= frame.y + frame.height ||
                box.y + box.height <= frame.y;
            expect(apart, `${id} and ${frames[index].name}`).toBe(!frames[index].nodes.includes(id));
        }
});

test('a shape of a drawing goes straight to its new points, or round a point at the same distance from it', () => {
    const half = (more: object, points: [number, number][], old: [number, number][]) =>
        onTheWay({ kind: 'dot', points, ...more }, old, 0.5).map((point) =>
            point.map((each) => Math.round(each * 10) / 10),
        );
    expect(half({}, [[50, 40]], [[60, 30]])).toEqual([[55, 35]]);
    expect(half({ about: [50, 30] }, [[50, 40]], [[60, 30]])).toEqual([[57.1, 37.1]]);
    // The shorter way, over the angle at which the count of angles starts again.
    expect(half({ about: [50, 30] }, [[40, 29]], [[40, 31]])).toEqual([[40, 30]]);
    // The ends of an arc go round its middle, which may go somewhere itself.
    const arc = half(
        { kind: 'arc' },
        [
            [52, 30],
            [52, 40],
            [62, 30],
        ],
        [
            [50, 30],
            [60, 30],
            [60, 30],
        ],
    );
    expect(arc).toEqual([
        [51, 30],
        [58.1, 37.1],
        [61, 30],
    ]);
});
