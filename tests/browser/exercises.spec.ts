// The exercises of a lesson: it stops for each, waits for the viewer, and goes on. The time of a lesson without a
// voice is the clock of the page, which these tests move on themselves.
import { join } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from 'playwright/test';
import { KINDS } from '../../engine/scenes/schemas.ts';
import type { Film } from '../../engine/shared/lesson/film.ts';
import { voiced } from '../installation.ts';
import { answersOf, choose, goOn, LESSON, played, turnOf, write } from './exercise.ts';
import { buttonOf, type Demo, expect, secondsOf, stageOf, test } from './test.ts';

const quiz = KINDS.quiz.meta.example;
const predict = KINDS.predict.meta.example;
const quote = KINDS.quote.meta.example;

/** The sentence of why comes with the answer of an exercise, and only with it. */
const answerOf = (page: Page, { why = '' }: { why?: string }) => stageOf(page).getByText(why);
const watchedOf = (page: Page) => page.getByRole('checkbox', { name: 'Watched' });
const endOf = ({ voice, spoken }: Film['segments'][number]) => voice + spoken;

async function opened(page: Page, demo: Demo) {
    await page.clock.install();
    await demo.open(LESSON);
    await buttonOf(page, 'Play').click();
}

test('a lesson stops where the question of an exercise ends and cannot be played past it; answered, it plays to its end', async ({
    page,
    demo,
}) => {
    write(demo, [quiz, null]);
    const { segments } = await demo.publish(LESSON);
    await opened(page, demo);
    await goOn(page);
    await expect(turnOf(page)).toBeVisible();
    await expect(answerOf(page, quiz)).toBeHidden();
    const asked = await secondsOf(page);
    expect(asked).toBeCloseTo(endOf(segments[0]), 1);
    // Neither the button nor the space bar nor a press on the picture starts it again, however long the viewer thinks.
    await expect(buttonOf(page, 'Play')).toBeDisabled();
    await page.keyboard.press('Space');
    await stageOf(page).getByRole('heading', { name: quiz.question }).click();
    await page.clock.fastForward(60_000);
    expect(await secondsOf(page)).toBe(asked);
    await expect(turnOf(page)).toBeVisible();

    await choose(page, 'An order with no items');
    await expect(answerOf(page, quiz)).toBeVisible();
    await expect(turnOf(page)).toBeHidden();
    await expect.poll(() => answersOf(demo)).toEqual({ 1: false });
    // The answer stays while the next segment speaks of it, and nothing is asked again.
    await goOn(page);
    await expect(stageOf(page)).toHaveAttribute('data-segment', '2');
    await expect(answerOf(page, quiz)).toBeVisible();
    await expect(watchedOf(page)).toBeChecked();
    await expect(turnOf(page)).toBeHidden();
    expect(answersOf(demo)).toEqual({ 1: false });
});

test('an exercise is answered with the keyboard, and nothing about it keeps somebody out', async ({ page, demo }) => {
    await played(page, demo, [quiz, null]);
    const { violations } = await new AxeBuilder({ page }).include('[data-stage]').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    const right = stageOf(page).getByRole('button', { name: 'An error with status 422' });
    // From what stands before the picture, over the first answer to the second.
    await buttonOf(page, 'Hide the plan').focus();
    for (let presses = 0; presses < 2; presses++) await page.keyboard.press('Tab');
    await expect(right).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(answerOf(page, quiz)).toBeVisible();
    await expect.poll(() => answersOf(demo)).toEqual({ 1: true });
});

test('the viewer may ask for the answer instead of giving one; nothing is kept then', async ({ page, demo }) => {
    write(demo, [quiz, null]);
    await demo.publish(LESSON);
    await opened(page, demo);
    await goOn(page);
    await buttonOf(page, 'Show the answer').click();
    await expect(answerOf(page, quiz)).toBeVisible();
    await goOn(page);
    await expect(watchedOf(page)).toBeChecked();
    expect(answersOf(demo)).toBeUndefined();
});

test('each exercise of a lesson is asked and kept by itself, however far one step carries the time', async ({
    page,
    demo,
}) => {
    write(demo, [quote, quiz, null, predict, null, quote]);
    const { segments } = await demo.publish(LESSON);
    await opened(page, demo);
    // One step goes over both exercises, as when the page was out of sight and drew nothing.
    await goOn(page);
    await expect(turnOf(page)).toBeVisible();
    await expect(stageOf(page)).toHaveAttribute('data-segment', '2');
    expect(await secondsOf(page)).toBeCloseTo(endOf(segments[1]), 1);
    await choose(page, 'An error with status 422');
    await goOn(page);
    await expect(stageOf(page)).toHaveAttribute('data-segment', '4');
    await expect(turnOf(page)).toBeVisible();
    await expect(answerOf(page, predict)).toBeHidden();
    await choose(page, 'An order with a total of 15');
    await expect.poll(() => answersOf(demo)).toEqual({ 2: true, 4: false });
    await goOn(page);
    await expect(watchedOf(page)).toBeChecked();
});

test('a film made when an exercise still said its own answer waits at the end of its voice, were that the end of the lesson', async ({
    page,
    demo,
}) => {
    write(demo, [quiz, null]);
    await demo.publish(LESSON);
    // Such a film has the exercise in one segment and nothing that keeps it; here with no rest after the voice.
    const file = join('versions', LESSON, '1/film.json');
    const film = demo.read(file);
    const [only] = film.segments;
    only.end = endOf(only);
    demo.write(file, { ...film, segments: [only], total: only.end });
    const marked: unknown[] = [];
    page.on(
        'request',
        (request) => new URL(request.url()).pathname === '/api/progress' && marked.push(request.postDataJSON()),
    );
    await opened(page, demo);
    await goOn(page);
    await expect(turnOf(page)).toBeVisible();
    expect(await secondsOf(page)).toBeCloseTo(only.end, 1);
    // The lesson is not over while it waits: nobody is told that it was watched.
    expect(marked).toEqual([]);
    await choose(page, 'An error with status 422');
    await expect(watchedOf(page)).toBeChecked();
    expect(marked).toEqual([{ lesson: LESSON, watched: true }]);
    await expect.poll(() => answersOf(demo)).toEqual({ 1: true });
});

test('another version of the lesson starts its exercises afresh: an answer to the old one is not given to the new', async ({
    page,
    demo,
}) => {
    write(demo, [quiz, null]);
    await demo.publish(LESSON);
    await opened(page, demo);
    await goOn(page);
    await choose(page, 'An order with no items');
    await buttonOf(page, 'Pause').click();
    // The same lesson, with another exercise in the same place.
    write(demo, [predict, null]);
    await demo.publish(LESSON);
    await buttonOf(page, 'Watch the newest').click();
    // It is asked as if for the first time, where the viewer was.
    await expect(stageOf(page).getByRole('heading', { name: predict.given })).toBeVisible();
    await expect(turnOf(page)).toBeVisible();
    await expect(answerOf(page, predict)).toBeHidden();
    await choose(page, 'An order with a total of 18');
    await expect.poll(() => answersOf(demo)).toEqual({ 1: true });
});

test('a spoken lesson stops at its exercise by its sound when no frame is drawn, and goes on from there when the sound was lost', async ({
    page,
    demo,
}) => {
    write(demo, [quiz, null]);
    voiced(demo.dir, LESSON, 4);
    const { segments } = await demo.publish(LESSON);
    await demo.open(LESSON);
    const sound = page.locator('audio');
    const at = () => sound.evaluate((audio: HTMLAudioElement) => audio.currentTime);
    await buttonOf(page, 'Play').click();
    // A page out of sight draws no frame while its sound plays on.
    await page.evaluate(() => {
        const draw = window.requestAnimationFrame;
        window.requestAnimationFrame = () => 0;
        addEventListener('drawn-again', () => Object.assign(window, { requestAnimationFrame: draw }));
    });
    await expect(turnOf(page)).toBeVisible();
    expect(await sound.evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(true);
    expect(await at()).toBeCloseTo(endOf(segments[0]), 1);
    // A browser that gave the sound up and read it anew has it at its start again.
    await page.evaluate(() => dispatchEvent(new Event('drawn-again')));
    await sound.evaluate((audio: HTMLAudioElement) => {
        audio.currentTime = 0;
    });
    await choose(page, 'An error with status 422');
    await expect(buttonOf(page, 'Pause')).toBeVisible();
    expect(await at()).toBeGreaterThanOrEqual(endOf(segments[0]) - 0.1);
});

test('an answer the server did not keep is said, and the lesson goes on', async ({ page, demo }) => {
    write(demo, [quiz, null]);
    await demo.publish(LESSON);
    await page.route('**/api/replies*', (route) =>
        route.fulfill({ status: 422, json: { error: 'the answer was refused' } }),
    );
    await opened(page, demo);
    await goOn(page);
    await expect(turnOf(page)).toBeVisible();
    await expect(page.getByRole('alert')).toBeHidden();
    await choose(page, 'An order with no items');
    await expect(page.getByRole('alert')).toHaveText('the answer was refused');
    await goOn(page);
    await expect(watchedOf(page)).toBeChecked();
});
