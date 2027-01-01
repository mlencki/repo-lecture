import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from 'playwright/test';
import { addNote } from '../../engine/server/course/notes.ts';
import { addRequest } from '../../engine/server/course/queue/add.ts';
import { askViewer, claimNextRequest } from '../../engine/server/course/queue/work.ts';
import { buttonOf, expect, PLANNED, stageOf, test, WRITTEN } from './test.ts';

const VIEWS: [place: string, shown: (page: Page) => Promise<unknown>][] = [
    [WRITTEN, (page) => page.getByText('Transcript').click()],
    [PLANNED, (page) => expect(buttonOf(page, 'Hide the plan')).toBeVisible()],
    ['plan', (page) => page.getByText(/^Your agent: /).click()],
    ['notes', (page) => expect(stageOf(page).first()).toBeAttached()],
    ['code', (page) => expect(page.getByRole('heading', { name: 'The code' })).toBeVisible()],
    ['code/~journeys', (page) => expect(page.getByRole('heading', { name: 'Journeys' })).toBeVisible()],
    ['profile', (page) => buttonOf(page, 'Settings').click()],
    ['scenes', (page) => expect(stageOf(page).first()).toBeAttached()],
    ['start', (page) => expect(page.getByRole('heading', { name: 'Reading the project' })).toBeVisible()],
];

/** The stage is a picture: what is said over it stands in the transcript. */
async function faultsIn(page: Page) {
    const { violations } = await new AxeBuilder({ page }).exclude('[data-stage]').analyze();
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html.slice(0, 160)).join(' | ')}`);
}

test('axe finds nothing that keeps somebody out of a view, in a dark and in a light theme', async ({ page, demo }) => {
    test.slow();
    await demo.publish();
    addNote(demo.c, { lesson: WRITTEN, version: 1, time: 15, text: 'Why 422?', kind: 'question' });
    addRequest(demo.c, { kind: 'write-lesson', lesson: PLANNED });
    askViewer(demo.c, claimNextRequest(demo.c)?.ticket ?? '', 'Which of the two routes?');
    for (const theme of ['midnight', 'paper']) {
        for (const [place, shown] of VIEWS) {
            await page.goto(demo.addressOf(place, `&theme=${theme}`));
            await shown(page);
            expect.soft(await faultsIn(page), `${place} in ${theme}`).toEqual([]);
        }
    }
});

test('the keyboard goes on in the view that was opened, and can pass by the bar', async ({ page, demo }) => {
    await demo.open('plan');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.getByRole('link', { name: 'Code', exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: 'The code' })).toBeFocused();
});

test('a view begins at its top, wherever the one before was left', async ({ page, demo }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await demo.open('plan');
    await page.getByRole('textbox', { name: 'Want it different?' }).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await page.evaluate(() => {
        location.hash = 'code';
    });
    await expect(page.getByRole('heading', { name: 'The code' })).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('axe finds nothing in the list of courses, and in the question before one is deleted', async ({
    page,
    install,
}) => {
    const { address } = await install('shop', 'blog');
    await page.goto(address);
    await expect(page.getByRole('heading', { name: 'Your courses' })).toBeVisible();
    expect.soft(await faultsIn(page)).toEqual([]);
    await page
        .getByRole('button', { name: /^Delete/ })
        .first()
        .click();
    expect(await faultsIn(page)).toEqual([]);
});
