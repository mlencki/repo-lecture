// The list of courses: what is chosen there, what is deleted there, and what the browser forgets with it.
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright/test';
import { documentRevision, readDocument } from '../../engine/server/course/documents.ts';
import { openInstallation } from '../../engine/server/course/installation.ts';
import { rewritePlan } from '../../engine/server/course/plan.ts';
import { addDemo, ROOT } from '../installation.ts';
import { buttonOf, expect, test } from './test.ts';

const nameIt = (root: string, id: string) =>
    writeFileSync(join(root, 'courses', id, 'course.json'), JSON.stringify({ name: `The ${id}` }));
const linkOf = (page: Page, id: string) => page.getByRole('link', { name: `The ${id}`, exact: true });
const listOf = (page: Page) => page.getByRole('heading', { name: 'Your courses' });
const inside = (page: Page) => page.getByRole('navigation', { name: 'Parts of the course' });

async function remove(page: Page, id: string) {
    await buttonOf(page, `Delete The ${id}`).click();
    await buttonOf(page, 'Delete the course').click();
    await expect(linkOf(page, id)).toBeHidden();
}

test('a course is chosen in the list or deleted there after a question, and the viewer stays at the list until they choose', async ({
    page,
    install,
}) => {
    const { root, address } = await install('shop', 'blog');
    for (const id of ['shop', 'blog']) nameIt(root, id);
    await page.goto(address);
    await expect(linkOf(page, 'blog')).toBeVisible();
    await linkOf(page, 'shop').click();
    await expect(inside(page)).toBeVisible();
    await expect(page).toHaveURL(/\?course=shop/);
    await buttonOf(page, 'Skip Orders').click();
    const depth = (id: string) =>
        JSON.parse(readFileSync(join(root, 'courses', id, 'programme.json'), 'utf8')).modules[0].depth;
    await expect.poll(() => depth('shop')).toBe('skip');
    expect(depth('blog')).not.toBe('skip');
    await page.getByRole('link', { name: 'repo-lecture' }).click();
    await expect(listOf(page)).toBeVisible();
    await page.goto(`${address}/?course=nowhere`);
    await expect(page.getByText('there is no course nowhere: there are blog, shop')).toBeVisible();
    await page.getByRole('link', { name: 'All courses' }).click();

    await buttonOf(page, 'Delete The blog').click();
    await buttonOf(page, 'Keep it').click();
    await expect(linkOf(page, 'blog')).toBeVisible();
    expect(existsSync(join(root, 'courses/blog'))).toBe(true);
    await page.goto(address);
    await expect(linkOf(page, 'blog')).toBeVisible();
    const left = page.waitForResponse(
        (response) => response.url().endsWith('/api/courses') && response.request().method() === 'GET',
    );
    await remove(page, 'blog');
    await (await left).finished();
    expect(existsSync(join(root, 'courses/blog'))).toBe(false);
    // One course is left. It is not opened for that: the viewer can still press things in the list.
    await buttonOf(page, 'Delete The shop').click();
    await buttonOf(page, 'Keep it').click();
    await expect(listOf(page)).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    // Opened anew, the page goes into the only course by itself, and the list is still a press away.
    await page.goto(address);
    await expect(inside(page)).toBeVisible();
    await expect(page).toHaveURL(/\?course=shop/);
    await page.getByRole('link', { name: 'repo-lecture' }).click();
    await expect(listOf(page)).toBeVisible();
    await expect(linkOf(page, 'shop')).toBeVisible();
});

test('a deleted course is gone from the list also when the list cannot be read again, and that is said until it can', async ({
    page,
    install,
}) => {
    const { root, address } = await install('shop', 'blog');
    for (const id of ['shop', 'blog']) nameIt(root, id);
    await page.goto(address);
    await expect(linkOf(page, 'blog')).toBeVisible();
    await page.route('**/api/courses', (route) => route.abort());
    await remove(page, 'blog');
    const notice = page.getByRole('alert').filter({ hasText: 'may be out of date' });
    await expect(notice).toBeVisible();
    await expect(linkOf(page, 'shop')).toBeVisible();
    await page.unroute('**/api/courses');
    await expect(notice).toBeHidden();
});

test('a course made anew under the name of a deleted one starts with nothing seen, and says when its plan changes', async ({
    page,
    install,
}) => {
    const { root, env, address } = await install('shop', 'blog');
    for (const id of ['shop', 'blog']) nameIt(root, id);
    const rewrite = (title: string) => {
        const c = openInstallation(env).open('shop');
        const plan = readDocument(c, 'programme');
        if (!plan) throw new Error('the shop has no plan');
        const [first, ...others] = plan.modules;
        rewritePlan(c, documentRevision(c, 'programme'), { ...plan, modules: [{ ...first, title }, ...others] });
    };
    const notice = page.getByText('Your agent changed the plan.');
    await page.goto(`${address}/?course=shop#plan`);
    await expect(page.getByRole('heading', { name: 'Your course' })).toBeVisible();
    rewrite('Orders, by the agent');
    await buttonOf(page, 'Fine').click();
    await page.goto(`${address}/?all`);
    await remove(page, 'shop');
    cpSync(join(ROOT, 'examples/demo/programme.json'), join(root, 'courses/shop/programme.json'), { recursive: true });
    nameIt(root, 'shop');
    for (const count of [1, 2, 3]) rewrite(`Orders ${count}`);
    await page.goto(`${address}/?course=shop#plan`);
    await expect(page.getByRole('heading', { name: 'Orders 3' })).toBeVisible();
    await expect(notice).toBeHidden();
    rewrite('Orders, once more');
    await expect(notice).toBeVisible();
});

test('a course that was added meanwhile is in the list when the viewer comes back to the window', async ({
    page,
    install,
}) => {
    const { root, address } = await install('shop', 'blog');
    await page.goto(address);
    await expect(listOf(page)).toBeVisible();
    addDemo(root, 'cellar');
    nameIt(root, 'cellar');
    await expect(linkOf(page, 'cellar')).toHaveCount(0);
    await page.evaluate(() => dispatchEvent(new Event('focus')));
    await expect(linkOf(page, 'cellar')).toBeVisible();
});
