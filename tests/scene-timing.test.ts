// When something is said or lit in a scene: not before what it is about is there, and within the voice of its segment.
import { expect, test } from 'vitest';
import { placing } from '../engine/scenes/cells/places.ts';
import { stateOf } from '../engine/scenes/holders/schema.ts';
import { withinVoice } from '../engine/scenes/parts/motion.ts';
import { pointing } from '../engine/scenes/parts/pointing.ts';
import { partingShare } from '../engine/scenes/runs/schema.ts';
import { KINDS, Scene } from '../engine/scenes/schemas.ts';
import { type FilmSegment, stillTime } from '../engine/shared/lesson/film.ts';

const segmentOf = (scene: object, spoken = 8): FilmSegment => ({
    scene: Scene.parse(scene),
    start: 0,
    voice: 0.3,
    spoken,
    end: 0.3 + spoken,
    captions: [],
    guess: false,
});

test('the light of a list moves on from the place it was at, and none lights without one', () => {
    const [was, scene] = [1, 2].map((at) => KINDS.chart.schema.parse({ ...KINDS.chart.meta.example, at }));
    const [before, segment] = [segmentOf(was), segmentOf(scene)];
    const lights = (time: number) => {
        const { drawn, stood } = pointing({ scene, segment, before, time }, 2);
        expect(stood).toEqual(was);
        return [0, 1].map((index) => drawn(index).light);
    };
    expect(lights(0)).toEqual([1, 0]);
    expect(lights(0.2)).toEqual([0.5, 0.5]);
    expect(lights(1)).toEqual([0, 1]);
    const alone = pointing({ scene, segment, before: undefined, time: 0 }, 2);
    expect([alone.stood, alone.drawn(1).strength]).toEqual([undefined, 1]);
});

test('what is said of a place of a grid stays with it while the window over the places moves on', () => {
    const at = (move: number, settled: number) =>
        placing({ left: 0, wide: 10, places: 5, first: 2, oldFirst: 0, move, settled });
    for (const [move, x] of [
        [0, 30],
        [0.5, 20],
        [1, 10],
    ]) {
        const { moved, lineAfter, hasOldGroups } = at(move, 0);
        expect([moved(3), lineAfter(2), hasOldGroups]).toEqual([x, x, move < 0.5]);
        // It goes to another place when the values have come.
        expect(lineAfter(5, 2)).toBe(x);
    }
    expect(at(1, 1).lineAfter(5, 2)).toBe(40);
    // Its old place is no longer in the window: it waits at the edge.
    expect(at(1, 0).lineAfter(5, 0)).toBe(0);
});

test('two runs part when the second has come down to the line where they do', () => {
    const second = (...through: number[]) => partingShare([{ through: [6, 7, 8] }, { through }]);
    expect(second(6, 7, 10)).toBe(0.5);
    expect(second(7, 8)).toBe(0);
    // It stops before that line: the end of its way tells.
    expect(second(6, 7)).toBe(1);
    expect(second(6)).toBe(1);
});

test('what becomes of a thing is said when those it is about have come', () => {
    const { schema, meta } = KINDS.holders;
    const things = [...meta.example.things, { id: 'spare', name: 'a spare mug' }];
    const scene = schema.parse({ ...meta.example, things });
    const states = (count: number) =>
        scene.things.map((thing) => stateOf(thing, scene, (holder) => scene.holders.indexOf(holder) < count));
    expect(states(1)).toEqual(['', '', '', '']);
    expect(states(2)).toEqual(['', '', 'shared by 2', 'nobody holds it']);
});

test('what comes last in a segment is there when its picture is taken, however short the voice', () => {
    for (const spoken of [1, 3, 8]) {
        const segment = segmentOf(KINDS.terminal.meta.example, spoken);
        const start = 0.3 + 0.9 * spoken;
        expect(withinVoice(segment, start, start, 0.6)).toBe(0);
        expect(withinVoice(segment, stillTime(segment), start, 0.6)).toBe(1);
    }
});
