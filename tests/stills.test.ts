import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { expect, test } from 'vitest';
import { prepareDraft } from '../engine/server/lesson/prepare.ts';
import { takeStills } from '../engine/server/lesson/stills.ts';
import { stillTime } from '../engine/shared/lesson/film.ts';
import { copyDemo, course } from './helpers.ts';

const ID = '01-01-an-order';

test('a still is taken of every segment of a film, and nothing on them is cut', async () => {
    const c = course(copyDemo().env);
    await expect(takeStills(c, ID)).rejects.toThrow('01-01-an-order has no draft yet: prepare it first');
    await prepareDraft(c, ID);
    const { taken, sheets } = await takeStills(c, ID, 'paper');
    expect(
        taken.map((still) => [still.segmentNumber, still.endPicture.slice(c.draftsDir.length), still.cutElements]),
    ).toEqual([1, 2, 3, 4, 5, 6].map((segment) => [segment, `/${ID}/stills/0${segment}.png`, []]));
    expect(sheets).toEqual([join(c.draftsDir, ID, 'stills/sheet-1.png')]);
    const png = readFileSync(taken[2].endPicture);
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    // Width and height are the two numbers after the header: half the stage.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([960, 540]);
    // Taken again in the same theme the picture is the same; in another theme it is another picture.
    expect(readFileSync((await takeStills(c, ID, 'paper')).taken[2].endPicture).equals(png)).toBe(true);
    expect(readFileSync((await takeStills(c, ID)).taken[2].endPicture).equals(png)).toBe(false);
}, 60_000);

test('what does not fit on the stage is named with the segment it is in', async () => {
    const c = course(copyDemo().env);
    const lesson = JSON.parse(readFileSync(c.lessonFile(ID), 'utf8'));
    // No space to break at: the caption cannot wrap and runs out of its room.
    lesson.segments[0].show = 'W'.repeat(400);
    writeFileSync(c.lessonFile(ID), JSON.stringify(lesson));
    await prepareDraft(c, ID);
    const { taken } = await takeStills(c, ID);
    // The stage, which the caption stretches, and the caption itself: each with the start of its text.
    expect(taken[0].cutElements).toEqual([
        'stage: Module 1 · OrdersHow an order is madeOne',
        `caption: ${'W'.repeat(40)}`,
    ]);
    expect(taken[1].cutElements).toEqual([]);
}, 60_000);

test('a still of a question is taken when its voice has ended, before any answer shows; of any other segment near its end', async () => {
    const film = await prepareDraft(course(copyDemo().env), '01-02-every-scene');
    const at = (type: string) => film.segments.findIndex(({ scene }) => scene.type === type);
    const [code, quiz, answer] = [at('code'), at('quiz'), at('quiz') + 1].map((index) => film.segments[index]);
    expect([code.scene.type, quiz.scene.type, answer.keeps]).toEqual(['code', 'quiz', true]);
    expect(stillTime(quiz)).toBe(quiz.voice + quiz.spoken);
    // The segment that says the answer keeps the quiz: its still shows the answer, all of it.
    expect(stillTime(answer)).toBeCloseTo(answer.end - 0.05 * (answer.end - answer.start), 5);
    expect(stillTime(code)).toBeCloseTo(code.end - 0.05 * (code.end - code.start), 5);
    // Without a rest after the voice the next segment, with the answer, begins as the voice ends.
    const hurried = { ...quiz, end: quiz.voice + quiz.spoken };
    expect(stillTime(hurried)).toBeLessThan(hurried.end);
    expect(stillTime(hurried)).toBeGreaterThan(hurried.end - 0.1);
});

test('what lights up one after another has a picture for each, also while the scene goes on moving; what only moves has one from its middle', async () => {
    const c = course(copyDemo().env);
    const lesson = JSON.parse(readFileSync(c.lessonFile(ID), 'utf8'));
    const say =
        'A sentence that is long enough for each thing in the picture to come in and to rest for a while before the next.';
    const drawn = (scene: object) => ({ say, general: true, scene });
    lesson.segments = [
        drawn({ type: 'title', points: ['One', 'Two', 'Three'] }),
        drawn({ type: 'lanes', lanes: ['one', 'two'].map((name) => ({ name, spans: [{ from: 0, to: 9 }] })) }),
        drawn({
            type: 'lanes',
            lanes: [
                { name: 'one', spans: [0, 6].map((from) => ({ from, to: from + 3 })) },
                { name: 'two', spans: [{ from: 3, to: 6 }] },
            ],
        }),
        drawn({
            type: 'table',
            columns: ['a', 'b'],
            rows: [
                ['1', '2'],
                ['3', '4'],
            ],
        }),
    ];
    writeFileSync(c.lessonFile(ID), JSON.stringify(lesson));
    await prepareDraft(c, ID);
    const { taken } = await takeStills(c, ID);
    expect(taken.map(({ earlierPictures }) => earlierPictures.map((file) => basename(file)))).toEqual([
        ['01-1.png', '01-2.png', '01-3.png'],
        ['02-1.png'],
        ['03-1.png', '03-2.png'],
        [],
    ]);
}, 60_000);
