// A count on the stage is of what the viewer has been shown so far, and not of what is still to come.
import { KINDS } from '../../engine/scenes/schemas.ts';
import { parseFilm, stillTime } from '../../engine/shared/lesson/film.ts';
import { LESSON, write } from './exercise.ts';
import { expect, stageOf, test } from './test.ts';

const held = { ...KINDS.holders.meta.example, title: 'Who holds the mug' };
const [toList, , ...otherHolds] = held.holds;

test('what is counted in a scene is said when all of it is there, also when the scene before moves on', async ({
    page,
    demo,
}) => {
    write(demo, [KINDS.copies.meta.example, { ...held, holds: [toList, ...otherHolds] } as typeof held, held]);
    await demo.publish(LESSON);
    const answer = page.waitForResponse(/\/film/);
    await page.goto(demo.addressOf(LESSON, '&frame'));
    const { segments } = parseFilm(await (await answer).json());
    await page.waitForFunction(() => window.__film !== undefined);
    const at = (time: number) => page.evaluate((now) => window.__setTime(now), time);
    for (const [segment, words] of [
        [segments[0], '3 copies'],
        [segments[2], 'shared by 2'],
    ] as const) {
        await at(segment.voice + 0.1);
        await expect(stageOf(page)).not.toContainText(words);
        await at(stillTime(segment));
        await expect(stageOf(page)).toContainText(words);
    }
});
