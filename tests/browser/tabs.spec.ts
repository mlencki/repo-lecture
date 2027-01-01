// The course open in many tabs of one browser, which allows a server only a few connections for all of them together.
import type { Page } from 'playwright/test';
import { buttonOf, expect, secondsOf, test, WRITTEN } from './test.ts';

/** Puts a tab behind the others or before them. A browser without windows takes every page to be seen, so the page is told. */
const show = (page: Page, seen: boolean) =>
    page.evaluate((visible) => {
        Object.defineProperty(document, 'hidden', { value: !visible, configurable: true });
        Object.defineProperty(document, 'visibilityState', {
            value: visible ? 'visible' : 'hidden',
            configurable: true,
        });
        document.dispatchEvent(new Event('visibilitychange'));
    }, seen);
const orders = (page: Page) => page.getByRole('heading', { name: 'Orders', exact: true });

test('the course opens in a seventh tab, and a tab the viewer comes back to shows what changed meanwhile', async ({
    page: first,
    context,
    demo,
}) => {
    await demo.open('plan');
    await expect(orders(first)).toBeVisible();
    let last = first;
    for (let count = 2; count <= 7; count++) {
        await show(last, false);
        last = await context.newPage();
        await last.goto(first.url(), { waitUntil: 'commit' });
        await expect(orders(last)).toBeVisible();
    }
    const plan = demo.read('programme.json');
    plan.modules[0].title = 'Orders, rewritten';
    demo.write('programme.json', plan);
    const rewritten = (page: Page) => page.getByRole('heading', { name: 'Orders, rewritten' });
    await expect(rewritten(last)).toBeVisible();
    await expect(rewritten(first)).toBeHidden();
    await show(last, false);
    await show(first, true);
    await expect(rewritten(first)).toBeVisible();
});

test('a tab opened behind the others reads the course at once', async ({ page, demo }) => {
    await page.addInitScript(() => Object.defineProperty(document, 'hidden', { value: true, configurable: true }));
    await demo.open('plan');
    await expect(orders(page)).toBeVisible();
});

test('a lesson without a voice waits while its tab is out of sight', async ({ page, demo }) => {
    await demo.publish();
    await demo.open(WRITTEN);
    await buttonOf(page, 'Play').click();
    await show(page, false);
    await expect(buttonOf(page, 'Play')).toBeVisible();
    const at = await secondsOf(page);
    await show(page, true);
    expect(await secondsOf(page)).toBe(at);
});
