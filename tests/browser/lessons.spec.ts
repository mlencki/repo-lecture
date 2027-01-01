// A lesson on the page: how it is asked for, played, made again and noted about.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright/test';
import { KINDS } from '../../engine/scenes/schemas.ts';
import { addNote, answerNote, readNotes } from '../../engine/server/course/notes.ts';
import { addRequest } from '../../engine/server/course/queue/add.ts';
import { readRequests } from '../../engine/server/course/queue/request-files.ts';
import { askViewer, claimNextRequest, reportProgress } from '../../engine/server/course/queue/work.ts';
import { voiced } from '../installation.ts';
import { LESSON, progressOf, write } from './exercise.ts';
import {
    buttonOf,
    type Demo,
    expect,
    leave,
    PLANNED,
    positionOf,
    rowOf,
    secondsOf,
    stageOf,
    test,
    together,
    WRITTEN,
} from './test.ts';

const asked = ({ c }: Demo) => readRequests(c).map(({ kind, lesson }) => [kind, lesson]);
const watchedOf = (page: Page) => page.getByRole('checkbox', { name: 'Watched' });
const noteOf = (page: Page) => page.getByRole('textbox', { name: 'A note about this moment' });

test('a lesson is asked for on its line or on its screen, and both say how far it is', async ({ page, demo }) => {
    await demo.publish();
    await demo.open(PLANNED);
    const screen = page.getByRole('region', { name: 'How far it is' });
    const make = rowOf(page, PLANNED).getByRole('button', { name: /^Make/ });
    await make.click();
    await expect(screen).toContainText('Next in line');
    await expect(make).toBeHidden();
    expect(asked(demo)).toEqual([['write-lesson', PLANNED]]);
    reportProgress(demo.c, claimNextRequest(demo.c)?.ticket ?? '', 'Reading the payments');
    await expect(screen).toContainText('In progress: reading the payments');
    await expect(rowOf(page, PLANNED)).toContainText('In progress: reading the payments');
    await screen.getByRole('button', { name: /^Stop/ }).click();
    await expect(screen).toContainText('Planned');
    expect(readRequests(demo.c)).toEqual([]);
    // One that was made without a voice can be given it.
    await demo.open('plan');
    await rowOf(page, WRITTEN)
        .getByRole('button', { name: /^Add the voice/ })
        .click();
    await expect.poll(() => asked(demo)).toEqual([['write-lesson', WRITTEN]]);
});

test('a lesson made again while it is watched stays as it was, and the page says a newer one is ready; an older one can be kept', async ({
    page,
    demo,
}) => {
    const file = `lessons/${WRITTEN}.json`;
    const first = demo.read(file);
    const again = async (title: string) => {
        demo.write(file, { ...first, title });
        await demo.publish();
    };
    await demo.publish();
    await demo.open(`${WRITTEN}@12`);
    const version = page.getByRole('combobox', { name: 'Version' });
    const notice = page.getByText('A newer version of this lesson is ready.');
    await expect(stageOf(page)).toContainText(first.title);
    await expect(version).toBeHidden();
    await buttonOf(page, 'Play').click();
    await again('Told again');
    await expect(notice).toBeVisible();
    // What is on the stage is still the film the viewer started, and it plays on.
    await expect(stageOf(page)).toContainText(first.title);
    const before = await secondsOf(page);
    await expect.poll(() => secondsOf(page)).toBeGreaterThan(before);
    await buttonOf(page, 'Watch the newest').click();
    await expect(stageOf(page)).toContainText('Told again');
    await expect(notice).toBeHidden();
    // A note begun in one version is about that one, whichever is on the stage when it is saved.
    await noteOf(page).fill('About the second');
    // Back to the first by choice, and it is kept: it becomes the newest.
    await version.selectOption('Version 1');
    await expect(stageOf(page)).toContainText(first.title);
    await buttonOf(page, 'Save a note').click();
    await expect.poll(() => readNotes(demo.c).map(({ version }) => version)).toEqual([2]);
    await buttonOf(page, 'Keep this one').click();
    await expect(version).toHaveValue('3');
    expect(demo.read(file).title).toBe(first.title);
    await expect(notice).toBeHidden();
    // The viewer stays on the one they kept: a newer one made after it is said, not put on the stage.
    await again('Told a third time');
    await expect(notice).toBeVisible();
    await expect(stageOf(page)).toContainText(first.title);
});

test('a lesson whose code has changed still plays, says so, and can be made again', async ({ page, demo }) => {
    await demo.publish();
    const file = join(demo.c.target, 'src/orders/create.js');
    writeFileSync(file, readFileSync(file, 'utf8').replaceAll('422', '400'));
    await demo.open(WRITTEN);
    await expect(stageOf(page)).toBeVisible();
    // By the player, and not only on the line of the lesson: what changed is said there alone.
    const notice = together(page, page.getByText('What changed'), page.getByText('Code has changed'));
    await expect(notice).toBeVisible();
    await expect(notice.locator('[data-lesson]')).toHaveCount(0);
    await notice.getByRole('button', { name: /^Update/ }).click();
    await expect(notice).toContainText('A new version is in line');
    expect(asked(demo)).toEqual([['write-lesson', WRITTEN]]);
});

test('a note is about the moment it was begun at; a question gets its answer in Notes, each in the lines it was written in', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open(WRITTEN);
    await positionOf(page).fill('15');
    await noteOf(page).pressSequentially('W');
    // The lesson goes on while the note is written.
    await positionOf(page).fill('20');
    await noteOf(page).pressSequentially('hy 422?\nAnd why not 400?');
    // A space in the field is a space, not the play button.
    await expect(buttonOf(page, 'Play')).toBeVisible();
    await buttonOf(page, 'Ask your agent').click();
    await expect(page.getByText('Asked at 0:15. The answer comes to Notes.')).toBeVisible();
    await noteOf(page).fill('Look at this again');
    // A second press before the first is answered saves nothing more.
    await buttonOf(page, 'Save a note').dblclick();
    await expect(page.getByText('Noted at 0:20.')).toBeVisible();
    await expect(noteOf(page)).toHaveValue('');
    expect(readNotes(demo.c).map(({ text, kind, time }) => [text, kind, time])).toEqual([
        ['Why 422?\nAnd why not 400?', 'question', 15],
        ['Look at this again', 'note', 20],
    ]);

    await page.getByRole('link', { name: 'Notes', exact: true }).click();
    const question = page.getByRole('article').filter({ hasText: 'Why 422?' });
    await expect(question).toContainText('Next in line');
    await expect(question).toContainText('“Before anything is charged');
    expect(await question.getByText('Why 422?').innerText()).toBe('Why 422?\nAnd why not 400?');
    answerNote(demo.c, readNotes(demo.c)[0].id, 'Two reasons:\n- it was understood\n- it cannot be carried out');
    const answer = question.getByText('Two reasons:');
    await expect(answer).toBeVisible();
    expect(await answer.innerText()).toBe('Two reasons:\n- it was understood\n- it cannot be carried out');
    // The picture of the moment leads back to it.
    await question.getByRole('link', { name: 'Watch from 0:15' }).click();
    await expect(positionOf(page)).toHaveValue('15');
});

test('a lesson is marked as watched by hand or by its end, and the space key plays and pauses it, once for each press', async ({
    page,
    demo,
}) => {
    const { total } = await demo.publish();
    const kept = () => Object.keys(progressOf(demo).watched ?? {});
    await demo.open(WRITTEN);
    await watchedOf(page).click();
    await expect(watchedOf(page)).toBeChecked();
    await expect.poll(kept).toEqual([WRITTEN]);
    await watchedOf(page).click();
    await expect(watchedOf(page)).not.toBeChecked();
    await expect.poll(kept).toEqual([]);

    // On the box the space key is the box's own.
    await watchedOf(page).blur();
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.keyboard.press('Space');
    await expect(buttonOf(page, 'Pause')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(buttonOf(page, 'Play')).toBeVisible();
    // Held down it is one press; with shift it is no key of the player.
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    await expect(buttonOf(page, 'Pause')).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.keyboard.press('Shift+Space');
    await expect(buttonOf(page, 'Pause')).toBeVisible();

    await positionOf(page).fill(String(total - 0.5));
    await expect(watchedOf(page)).toBeChecked();
    await expect(rowOf(page, WRITTEN)).toContainText('Watched');
    expect(kept()).toEqual([WRITTEN]);
});

test('the words of a lesson stand under it: the segment that plays is marked, and a press on another goes there', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open(WRITTEN);
    const words = page.getByRole('group').filter({ hasText: 'Transcript' }).getByRole('button');
    await expect(words).toHaveCount(0);
    await page.getByText('Transcript').click();
    await expect(words.first()).toHaveAttribute('aria-current', 'true');
    await words.nth(2).click();
    await expect(words.nth(2)).toHaveAttribute('aria-current', 'true');
    await expect(words.first()).not.toHaveAttribute('aria-current');
    await expect(page.locator('[data-segment="3"]')).toBeVisible();
    // The keys of the player work from there; Enter is that of the line.
    const at = await secondsOf(page);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => secondsOf(page)).toBeCloseTo(at + 5, 1);
    await page.keyboard.press('Space');
    await expect(buttonOf(page, 'Pause')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(buttonOf(page, 'Play')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect.poll(() => secondsOf(page)).toBeCloseTo(at, 1);
});

test('the arrows on a control of the picture move that, and not the lesson', async ({ page, demo }) => {
    write(demo, [KINDS.lanes.meta.example]);
    await demo.publish(LESSON);
    await demo.open(LESSON);
    await positionOf(page).fill('1');
    const control = stageOf(page).getByRole('slider');
    const before = await control.inputValue();
    await control.press('ArrowRight');
    await expect(control).not.toHaveValue(before);
    await expect(positionOf(page)).toHaveValue('1');
});

test('a lesson marked as watched and unmarked at once is left unmarked', async ({ page, demo }) => {
    await demo.publish();
    await demo.open(WRITTEN);
    const first = Promise.withResolvers<void>();
    await page.route(
        '**/api/progress*',
        async (route) => {
            await first.promise;
            await route.continue();
        },
        { times: 1 },
    );
    const watched = page.getByRole('checkbox', { name: 'Watched' });
    await watched.click();
    await watched.click();
    await expect(watched).not.toBeChecked();
    const second = page.waitForRequest((request) => request.postDataJSON()?.watched === false);
    first.resolve();
    await second;
    await expect.poll(() => demo.read('progress.json').watched).toEqual({});
    await expect(watched).not.toBeChecked();
});

test('the transcript follows the lesson, but not away from somebody who reads elsewhere in it', async ({
    page,
    demo,
}) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await demo.publish();
    await demo.open(WRITTEN);
    await page.getByText('Transcript').click();
    const lines = page.getByRole('group').filter({ hasText: 'Transcript' }).getByRole('button');
    await positionOf(page).press('End');
    await expect(lines.last()).toHaveAttribute('aria-current', 'true');
    await expect(lines.last()).toBeInViewport();
    await expect(lines.first()).not.toBeInViewport();
    await lines.first().scrollIntoViewIfNeeded();
    await positionOf(page).evaluate((slider: HTMLElement) => slider.focus({ preventScroll: true }));
    for (let presses = 0; presses < 2; presses++) await page.keyboard.press('ArrowLeft');
    await expect(lines.last()).not.toHaveAttribute('aria-current');
    await expect(lines.first()).toBeInViewport();
});

test('Watched stays pressed while the course is read again, though the server says meanwhile that it changed', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open(WRITTEN);
    const watched = page.getByRole('checkbox', { name: 'Watched' });
    await expect(watched).toBeVisible();
    // Longer than the server takes to tell of the change the press made.
    await page.route('**/api/state*', async (route) => {
        const response = await route.fetch();
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.fulfill({ response }).catch(() => {});
    });
    await watched.click();
    const seen = await watched.evaluate(async (box: HTMLInputElement) => {
        const states = new Set<boolean>();
        for (const end = performance.now() + 4000; performance.now() < end; await new Promise(requestAnimationFrame))
            states.add(box.checked);
        return [...states];
    });
    expect(seen).toEqual([true]);
});

test('the stage and the play button are in sight whatever stands over them', async ({ page, demo }) => {
    demo.write(`lessons/${WRITTEN}.json`, {
        ...demo.read(`lessons/${WRITTEN}.json`),
        title: 'How an order is made of a cart, step by step, from the request to the charge',
    });
    const programme = demo.read('programme.json');
    programme.modules[0].lessons[0].needs = programme.modules[0].lessons[1].teaches;
    demo.write('programme.json', programme);
    for (const lesson of [WRITTEN, '01-02-every-scene']) await demo.publish(lesson);
    addRequest(demo.c, { kind: 'write-lesson', lesson: PLANNED });
    askViewer(demo.c, claimNextRequest(demo.c)?.ticket ?? '', 'Which of the two routes?\n1. Orders\n2. Carts');
    addRequest(demo.c, { kind: 'write-lesson', lesson: WRITTEN });
    const endOfControls = () =>
        buttonOf(page, 'Play').evaluate((button) => button.getBoundingClientRect().bottom + scrollY);
    for (const size of [
        { width: 1280, height: 720 },
        { width: 1920, height: 1080 },
    ]) {
        await page.setViewportSize(size);
        await leave(page);
        await demo.open(WRITTEN);
        await expect(page.getByText('A new version is in line').first()).toBeVisible();
        await expect(page.getByText('Watch first:')).toBeVisible();
        await expect(page.getByText('Which of the two routes?').filter({ visible: true }).first()).toBeVisible();
        await expect.poll(endOfControls).toBeLessThanOrEqual(size.height);
        await buttonOf(page, 'Hide the plan').click();
        await expect.poll(endOfControls).toBeLessThanOrEqual(size.height);
        await buttonOf(page, 'Show the plan').click();
    }
});

test('for who asked for less motion a picture is whole as soon as its segment begins', async ({ page, demo }) => {
    await demo.publish();
    await demo.open(WRITTEN);
    await page.getByText('Transcript').click();
    await page.getByRole('button', { name: /The handler starts by finding the cart/ }).click();
    const caption = stageOf(page).getByText('The handler starts by finding the cart');
    await expect(caption).not.toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(caption).toHaveCSS('opacity', '1');
});

test('a spoken lesson follows its voice to the end; the newest version has its own sound', async ({ page, demo }) => {
    voiced(demo.dir, WRITTEN, 1);
    await demo.publish();
    await demo.open(WRITTEN);
    await expect(stageOf(page)).toBeVisible();
    await expect(page.getByText('This lesson has no voice')).toBeHidden();
    const sound = () =>
        page
            .locator('audio')
            .evaluate(({ paused, duration, currentTime }: HTMLAudioElement) => ({ paused, duration, currentTime }));
    await buttonOf(page, 'Play').click();
    // The time of the stage is the time of the sound.
    await expect.poll(() => secondsOf(page)).toBeGreaterThan(0.2);
    expect(await sound()).toMatchObject({ paused: false });
    const total = voiced(demo.dir, WRITTEN, 2);
    await demo.publish();
    await buttonOf(page, 'Watch the newest').click();
    await expect.poll(sound).toMatchObject({ paused: true, duration: total });
    await positionOf(page).fill(String(total - 0.5));
    await buttonOf(page, 'Play').click();
    await expect(watchedOf(page)).toBeChecked();
    expect((await sound()).currentTime).toBeCloseTo(total, 1);
});

test('a voice the browser cannot play stops, and does not take the lesson to its end unheard', async ({
    page,
    demo,
}) => {
    voiced(demo.dir, WRITTEN, 1);
    await demo.publish();
    await demo.open(WRITTEN);
    await buttonOf(page, 'Play').click();
    await expect.poll(() => secondsOf(page)).toBeGreaterThan(0.2);
    // As Firefox does where the computer has no sound device: it tells of an error, and plays on.
    const isPaused = await page.locator('audio').evaluate((audio: HTMLAudioElement) => {
        audio.dispatchEvent(new Event('error'));
        return audio.paused;
    });
    expect(isPaused).toBe(true);
    const notice = page.getByText('The voice of this lesson could not be played.');
    await expect(notice).toBeVisible();
    // Another try reads the sound anew, so that it fails again, or plays from where the lesson is.
    const at = await secondsOf(page);
    await buttonOf(page, 'Play').click();
    await expect(notice).toBeHidden();
    await expect.poll(() => secondsOf(page)).toBeGreaterThan(at);
});

test('what the server did not take is said where it was asked', async ({ page, demo }) => {
    await demo.publish();
    await demo.open(WRITTEN);
    await expect(stageOf(page)).toBeVisible();
    await page.route(/\/api\/(queue|progress|notes)/, (route) => route.abort());
    const refusal = page.getByRole('alert').filter({ hasText: 'could not be reached' });
    const row = rowOf(page, PLANNED);
    /** What was pressed with the refusal beside it: the part that holds both holds neither the picture nor the plan. */
    const saidBy = (pressed: Locator) =>
        together(page, pressed, refusal)
            .filter({ hasNot: stageOf(page) })
            .filter({ hasNot: row });
    await row.getByRole('button', { name: /^Make/ }).click();
    await expect(row.getByRole('alert')).toContainText('could not be reached');
    await watchedOf(page).click();
    await expect(saidBy(watchedOf(page))).toBeVisible();
    await expect(watchedOf(page)).not.toBeChecked();
    await noteOf(page).fill('Kept when it was not saved.');
    await buttonOf(page, 'Save a note').click();
    await expect(saidBy(noteOf(page))).toBeVisible();
    await expect(refusal).toHaveCount(3);
    await expect(noteOf(page)).toHaveValue('Kept when it was not saved.');
    expect(readRequests(demo.c)).toEqual([]);
});

test('a note leads into the newest version of its lesson, also when an older one is read last', async ({
    page,
    demo,
}) => {
    voiced(demo.dir, WRITTEN, 2);
    await demo.publish();
    const note = (text: string) => addNote(demo.c, { lesson: WRITTEN, time: 1000, text, kind: 'note' });
    note('At the very end');
    const older = Promise.withResolvers<void>();
    await page.route('**/film?version=1*', async (route) => {
        await older.promise;
        await route.continue();
    });
    await demo.open('notes');
    await expect(page.getByText('At the very end')).toBeVisible();
    // The newer version is shorter: the note leads to its last moment.
    const total = voiced(demo.dir, WRITTEN, 1);
    await demo.publish();
    const moments = page.getByRole('link', { name: 'Watch from 16:40' });
    await expect(moments).toHaveAttribute('href', `#${WRITTEN}@${total}`);
    const late = page.waitForResponse(/film\?version=1/);
    older.resolve();
    await (await late).finished();
    // What comes on the page after that shows that the late answer was dealt with.
    note('Written later');
    await expect(page.getByText('Written later')).toBeVisible();
    for (const moment of await moments.all()) await expect(moment).toHaveAttribute('href', `#${WRITTEN}@${total}`);
});

test('a version made with a newer repo-lecture is told as that, and the one before still plays', async ({
    page,
    demo,
}) => {
    await demo.publish();
    const [first, second] = [1, 2].map((version) => `versions/${WRITTEN}/${version}`);
    mkdirSync(join(demo.dir, second));
    demo.write(`${second}/film.json`, { ...demo.read(`${first}/film.json`), version: 2, format: 99 });
    await demo.open('plan');
    await expect(rowOf(page, WRITTEN)).toContainText('Update repo-lecture to watch');
    await demo.open(WRITTEN);
    await expect(page.getByRole('alert')).toContainText('This lesson was made with a newer version of repo-lecture.');
    await page.getByRole('combobox', { name: 'Version' }).selectOption('Version 1');
    await expect(buttonOf(page, 'Play')).toBeVisible();
    await expect(stageOf(page)).toBeVisible();
    await expect(buttonOf(page, 'Watch the newest')).toBeHidden();
});

test('a lesson whose film is damaged says so, and can be made again', async ({ page, demo }) => {
    await demo.publish();
    demo.write(`versions/${WRITTEN}/1/film.json`, {});
    await demo.open(WRITTEN);
    await expect(page.getByRole('alert')).toContainText('This lesson is damaged. Make it again to watch it.');
    await page
        .getByRole('button', { name: /^Make again/ })
        .first()
        .click();
    await expect(page.getByText('A new version is in line').first()).toBeVisible();
    expect(asked(demo)).toEqual([['write-lesson', WRITTEN]]);
});

test('an older version that is damaged leads to the newest one, and is not offered to be made again', async ({
    page,
    demo,
}) => {
    const file = `lessons/${WRITTEN}.json`;
    await demo.publish();
    demo.write(file, { ...demo.read(file), title: 'Made again' });
    await demo.publish();
    demo.write(`versions/${WRITTEN}/1/film.json`, {});
    await demo.open(WRITTEN);
    await expect(stageOf(page)).toBeVisible();
    await page.getByRole('combobox', { name: 'Version' }).selectOption('1');
    await expect(page.getByRole('alert')).toHaveText('This version is damaged. Watch the newest one instead.');
    await buttonOf(page, 'Watch the newest').click();
    await expect(stageOf(page)).toBeVisible();
});

test('what a newer repo-lecture wrote is told in plain words, also when a press runs into it', async ({
    page,
    demo,
}) => {
    const told = page.getByText(
        'A part of this course was made with a newer version of repo-lecture. Update repo-lecture to see it.',
    );
    await demo.publish();
    demo.write('progress.json', { format: 99 });
    await demo.open(WRITTEN);
    await expect(told).toHaveCount(1);
    await watchedOf(page).click();
    await expect(told).toHaveCount(2);
    await expect(page.getByText('progress.json')).toHaveCount(0);
    await expect(page.getByText('Your agent can repair it')).toHaveCount(0);
});

test('a project whose folder is gone is told in plain words, and its lessons play', async ({ page, demo }) => {
    await demo.publish();
    rmSync(demo.c.target, { recursive: true });
    await demo.open(WRITTEN);
    await expect(page.getByText('The folder of this project is not where it was.')).toBeVisible();
    await expect(page.getByText('Lessons that are made still play.')).toBeVisible();
    await expect(page.getByText('compose')).toHaveCount(0);
    await expect(stageOf(page)).toBeVisible();
});
