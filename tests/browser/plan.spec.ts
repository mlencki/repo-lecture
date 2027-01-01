// The plan and what else the viewer decides about the course: which lessons, and which kinds of picture.
import type { Page } from 'playwright/test';
import { KINDS } from '../../engine/scenes/schemas.ts';
import type { Course } from '../../engine/server/course/course.ts';
import { documentRevision, readDocument } from '../../engine/server/course/documents.ts';
import { rewritePlan } from '../../engine/server/course/plan.ts';
import { addRequest } from '../../engine/server/course/queue/add.ts';
import { readRequests } from '../../engine/server/course/queue/request-files.ts';
import { askViewer, claimNextRequest, reportProgress } from '../../engine/server/course/queue/work.ts';
import type { DocumentOf } from '../../engine/shared/course/documents.ts';
import { buttonOf, expect, PLANNED, rowOf, test } from './test.ts';

type Plan = NonNullable<DocumentOf<'programme'>>;

const moduleOf = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const noticeOf = (page: Page) => page.getByText('Your agent changed the plan.');
/** Writes the plan as the agent does: over the newest one, which is kept. */
function rewritten(c: Course, title: string): void {
    const plan = readDocument(c, 'programme') as Plan;
    const [first, ...others] = plan.modules;
    rewritePlan(c, documentRevision(c, 'programme'), { ...plan, modules: [{ ...first, title }, ...others] });
}

test('a module is left out with one word and cancelled with another; the count follows, and the file has it', async ({
    page,
    demo,
}) => {
    const last = () => demo.read('programme.json').modules[1];
    await demo.publish();
    addRequest(demo.c, { kind: 'write-lesson', lesson: '02-01-the-application' });
    await demo.open('plan');
    await expect(
        page.getByText('1 of 4 lessons ready, about 17 minutes in all. You can start watching now.'),
    ).toBeVisible();
    await buttonOf(page, 'Skip The shop around them').click();
    await expect(page.getByText('1 of 3 lessons ready, about 14 minutes in all.')).toBeVisible();
    expect(last()).toMatchObject({ depth: 'skip' });
    // What waited of it is no longer made.
    expect(readRequests(demo.c)).toEqual([]);
    await buttonOf(page, 'Include The shop around them').click();
    await expect(page.getByText('1 of 4 lessons ready')).toBeVisible();
    // Taken back, it is as deep as it was.
    expect(last().depth).toBe('overview');
});

test('the rest of the course is asked for with one press, lesson by lesson, and cancelled with another', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open('plan');
    await buttonOf(page, 'Make the rest').click();
    await expect(rowOf(page, '02-01-the-application')).toContainText('In line, 2 before it');
    expect(readRequests(demo.c).map(({ lesson }) => lesson)).toEqual([
        '01-02-every-scene',
        PLANNED,
        '02-01-the-application',
    ]);
    // A lesson is cancelled by itself too.
    await rowOf(page, PLANNED)
        .getByRole('button', { name: /^Cancel/ })
        .click();
    await expect(rowOf(page, PLANNED)).toContainText('Planned');
    await buttonOf(page, 'Make the rest').click();
    await buttonOf(page, 'Cancel all waiting').click();
    await expect(buttonOf(page, 'Make the rest')).toBeVisible();
    expect(readRequests(demo.c)).toEqual([]);
});

test('a change in words goes to the agent, and the plan says how far it is; one that is refused stays in the field', async ({
    page,
    demo,
}) => {
    await demo.open('plan');
    const tell = page.getByRole('textbox', { name: 'Want it different?' });
    await tell.fill('x'.repeat(4001));
    await tell.press('Enter');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(tell).toHaveValue('x'.repeat(4001));
    await tell.fill('Less about payments, more about carts.');
    await tell.press('Enter');
    await expect(page.getByText('Your change of the plan: next in line.')).toBeVisible();
    await expect(tell).toHaveValue('');
    expect(readRequests(demo.c)).toMatchObject([
        { kind: 'revise-programme', comment: 'Less about payments, more about carts.' },
    ]);
    const { ticket = '' } = claimNextRequest(demo.c) ?? {};
    reportProgress(demo.c, ticket, 'Reading src/Cart.js');
    await expect(page.getByText('Your change of the plan: in progress: reading src/Cart.js.')).toBeVisible();
    askViewer(demo.c, ticket, 'Which carts?');
    await expect(page.getByText('Your change of the plan: needs your answer.')).toBeVisible();
});

test('what is typed while the line before is being sent stays in the field', async ({ page, demo }) => {
    await demo.open('plan');
    const sent = Promise.withResolvers<void>();
    await page.route('**/api/queue*', async (route) => {
        await sent.promise;
        await route.continue();
    });
    const tell = page.getByRole('textbox', { name: 'Want it different?' });
    await tell.fill('Less about payments');
    await tell.press('Enter');
    await tell.fill('More about carts');
    sent.resolve();
    await expect(page.getByText('Your change of the plan: next in line.')).toBeVisible();
    await expect(buttonOf(page, 'Send')).toBeEnabled();
    await expect(tell).toHaveValue('More about carts');
});

test('a change made while the page still shows an older plan is made on the newest one, and nothing of the agent is lost', async ({
    page,
    demo,
}) => {
    await demo.open('plan');
    await expect(moduleOf(page, 'Orders')).toBeVisible();
    // The page is told of the rewrite and cannot read it yet: it still shows the old plan.
    const missed = page.waitForRequest('**/api/state*');
    await page.route('**/api/state*', (route) => route.abort());
    const plan = demo.read('programme.json');
    plan.modules[0].title = 'Orders, rewritten';
    demo.write('programme.json', plan);
    await missed;
    await expect(page.getByRole('alert')).toContainText('may be out of date');
    await page.unroute('**/api/state*');
    await buttonOf(page, 'Skip Orders').click();
    await expect(moduleOf(page, 'Orders, rewritten')).toBeVisible();
    await expect
        .poll(() => demo.read('programme.json').modules[0])
        .toMatchObject({ title: 'Orders, rewritten', depth: 'skip' });
});

test('when the agent rewrites the plan the page says so, after a reload too, and the viewer can go back, to any earlier plan as well', async ({
    page,
    demo,
}) => {
    const plan = () => demo.read('programme.json');
    await demo.open('plan');
    await expect(moduleOf(page, 'Orders')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Go back to an earlier plan' })).toHaveCount(0);
    // What the viewer goes back to is the plan as they had shaped it.
    await buttonOf(page, 'Skip Orders').click();
    await expect.poll(() => plan().modules[0].depth).toBe('skip');
    const mine = plan();
    rewritten(demo.c, 'Orders, by the agent');
    await expect(moduleOf(page, 'Orders, by the agent')).toBeVisible();
    await expect(noticeOf(page)).toBeVisible();
    await page.reload();
    await buttonOf(page, 'Go back to how it was').click();
    await expect(moduleOf(page, 'Orders')).toBeVisible();
    expect(plan()).toEqual(mine);
    await expect(noticeOf(page)).toBeHidden();
    // Choosing a plan does nothing yet: going back to it is a press of its own.
    await page.getByRole('combobox', { name: 'Go back to an earlier plan' }).selectOption('Plan 2');
    expect(plan()).toEqual(mine);
    await buttonOf(page, 'Go back to plan 2').click();
    await expect(moduleOf(page, 'Orders, by the agent')).toBeVisible();
    await expect(buttonOf(page, 'Go back to plan 2')).toBeHidden();
    await expect(noticeOf(page)).toBeHidden();
    // What the agent changes after that is said again.
    rewritten(demo.c, 'Orders, once more');
    await expect(noticeOf(page)).toBeVisible();
    await buttonOf(page, 'Fine').click();
    await expect(noticeOf(page)).toBeHidden();
});

test('a viewer who leaves the plan while they go back to an earlier one is not told that their agent changed it', async ({
    page,
    demo,
}) => {
    await demo.open('plan');
    await expect(moduleOf(page, 'Orders')).toBeVisible();
    rewritten(demo.c, 'Orders, by the agent');
    await buttonOf(page, 'Fine').click();
    await page.getByRole('combobox', { name: 'Go back to an earlier plan' }).selectOption('Plan 1');
    const answer = Promise.withResolvers<void>();
    await page.route('**/api/programme/restore*', async (route) => {
        const response = await route.fetch();
        await answer.promise;
        await route.fulfill({ response });
    });
    await buttonOf(page, 'Go back to plan 1').click();
    await page.getByRole('link', { name: 'Code', exact: true }).click();
    answer.resolve();
    await page.getByRole('link', { name: 'Course', exact: true }).click();
    await expect(moduleOf(page, 'Orders')).toBeVisible();
    await expect(noticeOf(page)).toBeHidden();
});

test('the viewer turns off the kinds of scene the agent must not use, one by one or a whole group', async ({
    page,
    demo,
}) => {
    await demo.open('scenes');
    const off = () => demo.read('course.json').without;
    await page.getByRole('checkbox', { name: 'quiz', exact: true }).uncheck();
    await expect.poll(off).toEqual(['quiz']);
    const data = Object.entries(KINDS).flatMap(([kind, { meta }]) => (meta.group === 'Data' ? [kind] : []));
    const group = page.getByRole('checkbox', { name: 'All of Data' });
    await group.uncheck();
    await expect.poll(off).toEqual(['quiz', ...data]);
    await group.check();
    await expect.poll(off).toEqual(['quiz']);
});

test('a button whose sending broke on the page says so and can be pressed again', async ({ page, demo }) => {
    await demo.open('plan');
    await page.evaluate(() => {
        const { fetch } = window;
        window.fetch = () => {
            window.fetch = fetch;
            throw new Error('broken for a test');
        };
    });
    await buttonOf(page, 'Make the whole course').click();
    await expect(page.getByRole('alert')).toContainText('Something went wrong');
    await buttonOf(page, 'Make the whole course').click();
    await expect(buttonOf(page, 'Cancel all waiting')).toBeVisible();
    expect(readRequests(demo.c)).toHaveLength(4);
});
