// The policy the server sends with the page, held against the page itself: nothing the page does is refused by it.
import type { Page } from 'playwright/test';
import { voiced } from '../installation.ts';
import { buttonOf, expect, leave, positionOf, secondsOf, stageOf, test, WRITTEN } from './test.ts';

const EVERY_SCENE = '01-02-every-scene';

/** What the policy refuses from here on, whatever asked for it. */
async function refusals(page: Page): Promise<string[]> {
    const refused: string[] = [];
    await page.exposeFunction('refusedByPolicy', (what: string) => refused.push(what));
    await page.addInitScript(() =>
        document.addEventListener('securitypolicyviolation', ({ effectiveDirective, blockedURI, sample }) =>
            (window as any).refusedByPolicy(`${effectiveDirective} ${blockedURI} ${sample}`),
        ),
    );
    return refused;
}

/** Every picture that is asked for comes. */
const pictured = (page: Page) =>
    expect
        .poll(() =>
            page.evaluate(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0)),
        )
        .toBe(true);

test('the page is drawn under its policy in every view, and what a flaw of it would try is stopped', async ({
    page,
    demo,
}) => {
    await demo.publish();
    const refused = await refusals(page);
    for (const view of ['code', 'plan', 'notes', 'scenes', 'profile', WRITTEN]) {
        await leave(page);
        await page.goto(demo.addressOf(view, '&theme=paper'));
        await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible();
        await pictured(page);
    }
    expect(refused).toEqual([]);

    // The policy does refuse: what a flaw of the page would try is stopped, and this test would have seen it.
    await page.evaluate(() => {
        document.body.append(Object.assign(document.createElement('script'), { textContent: 'window.ran = true' }));
        document.body.append(Object.assign(document.createElement('img'), { src: 'https://evil.example/x.png' }));
        return fetch('https://evil.example/').catch(() => {});
    });
    await expect
        .poll(() => refused.map((what) => what.split(' ')[0]).sort())
        .toEqual(['connect-src', 'img-src', 'script-src-elem']);
    expect(await page.evaluate(() => 'ran' in window)).toBe(false);
});

test('a lesson is spoken and every scene there is drawn under the policy of the page', async ({ page, demo }) => {
    voiced(demo.dir, EVERY_SCENE, 2);
    const { segments } = await demo.publish(EVERY_SCENE);
    const refused = await refusals(page);
    await demo.open(EVERY_SCENE);
    await buttonOf(page, 'Play').click();
    await expect.poll(() => secondsOf(page)).toBeGreaterThan(0.1);
    await buttonOf(page, 'Pause').click();
    for (const [index, { start, end }] of segments.entries()) {
        await positionOf(page).fill(String((start + end) / 2));
        await expect(stageOf(page)).toHaveAttribute('data-segment', String(index + 1));
    }
    await pictured(page);
    // Alone on the page, as a still and a video are taken of it: there the tool sets the time.
    await leave(page);
    await page.goto(demo.addressOf(EVERY_SCENE, '&frame'));
    await expect(stageOf(page)).toBeVisible();
    for (const [index, { start, end }] of segments.entries()) {
        await page.evaluate((time) => window.__setTime(time), (start + end) / 2);
        await expect(stageOf(page)).toHaveAttribute('data-segment', String(index + 1));
    }
    await pictured(page);
    expect(refused).toEqual([]);
});

test('the list of courses is drawn under the policy of the page', async ({ page, install }) => {
    const { address } = await install('shop', 'blog');
    const refused = await refusals(page);
    await page.goto(address);
    await expect(page.getByRole('button', { name: /^Delete/ })).toHaveCount(2);
    await pictured(page);
    expect(refused).toEqual([]);
});
