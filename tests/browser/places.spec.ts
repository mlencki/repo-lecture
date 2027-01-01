// Where the viewer is, and what stays theirs while the course changes under them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright/test';
import { addRequest } from '../../engine/server/course/queue/add.ts';
import { readRequests } from '../../engine/server/course/queue/request-files.ts';
import { claimNextRequest } from '../../engine/server/course/queue/work.ts';
import { ROOT, serve } from '../installation.ts';
import { aboutOf, buttonOf, expect, leave, PLANNED, positionOf, rowOf, stageOf, test, WRITTEN } from './test.ts';

const viewOf = (page: Page, name: string) =>
    page.getByRole('navigation', { name: 'Parts of the course' }).getByRole('link', { name, exact: true });
const viewsOf = (page: Page) => page.getByRole('navigation', { name: 'Parts of the course' }).getByRole('link');

test('a course opens at the lesson to watch with the whole course beside it, and where the viewer is stands in the address', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open();
    await expect(stageOf(page)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`#${WRITTEN}$`));
    await expect(viewsOf(page)).toHaveText(['Course', 'Plan', 'Code']);
    await expect(viewOf(page, 'Course')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('[data-lesson]')).toHaveCount(4);
    await expect(rowOf(page, WRITTEN)).toHaveAttribute('aria-current', 'true');
    await viewOf(page, 'Plan').click();
    await expect(viewOf(page, 'Plan')).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(/#plan$/);
    await expect(page).toHaveTitle(/^The plan · /);
    await page.goBack();
    await expect(viewOf(page, 'Course')).toHaveAttribute('aria-current', 'page');
    await expect(stageOf(page)).toBeVisible();
});

test('the plan beside a lesson is folded away, and stays so in the next lesson and after a reload', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open(WRITTEN);
    await expect(rowOf(page, PLANNED)).toBeVisible();
    await buttonOf(page, 'Hide the plan').click();
    await expect(rowOf(page, PLANNED)).toBeHidden();
    await leave(page);
    await demo.open(PLANNED);
    await expect(rowOf(page, PLANNED)).toBeHidden();
    // Where a lesson is gone, the plan is the only way on.
    await leave(page);
    await demo.open('09-09-gone');
    await expect(rowOf(page, PLANNED)).toBeVisible();
    await leave(page);
    await demo.open(PLANNED);
    await buttonOf(page, 'Show the plan').click();
    await expect(rowOf(page, PLANNED)).toBeVisible();
});

test('an address the viewer kept leads where it always did, and one that names nothing leads to the course', async ({
    page,
    demo,
}) => {
    await demo.publish();
    const opens = async (place: string, what: Locator) => {
        await leave(page);
        await demo.open(place);
        await expect(what).toBeVisible();
    };
    await opens(`${WRITTEN}@15`, stageOf(page));
    await expect(positionOf(page)).toHaveValue('15');
    await opens('plan', page.getByRole('heading', { name: 'Your course' }));
    await opens('code/orders', page.getByRole('heading', { name: 'Orders', level: 1 }));
    await opens('profile', page.getByRole('heading', { name: 'About you' }));
    // A name that every object of the language has.
    await leave(page);
    await demo.open('constructor');
    await expect(stageOf(page)).toBeVisible();
    await expect(viewOf(page, 'Course')).toHaveAttribute('aria-current', 'page');
});

test('a course with a plan and no lesson opens at the plan', async ({ page, demo }) => {
    await demo.open();
    await expect(buttonOf(page, 'Make the whole course')).toBeVisible();
    await expect(page).toHaveURL(/#plan$/);
});

test('a new course begins with three steps: the project is read while the viewer says who they are, and the plan comes of both', async ({
    page,
    demo,
}) => {
    demo.without('profile.json', 'map.json', 'programme.json', 'lessons');
    await demo.open();
    await expect(viewsOf(page)).toHaveText(['Start']);
    const steps = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
    await expect(steps.getByRole('heading')).toHaveText(['Reading the project', 'A few words about you', 'Your plan']);
    await expect(steps.nth(1)).toContainText('Answer now');
    addRequest(demo.c, { kind: 'refresh-map' });
    claimNextRequest(demo.c);
    await expect(steps.nth(0)).toContainText('In progress');
    await aboutOf(page).fill('I write PHP.\nI have an hour.');
    await buttonOf(page, 'Save').click();
    await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible();
    expect(demo.read('profile.json')).toEqual({ about: 'I write PHP.\nI have an hour.' });
    await expect(steps.nth(1)).not.toContainText('Answer now');
});

test('who does not want to say anything about themselves passes that step', async ({ page, demo }) => {
    demo.without('profile.json', 'programme.json', 'lessons');
    await demo.open();
    await buttonOf(page, 'Skip').click();
    await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible();
    expect(demo.read('profile.json')).toEqual({ about: '' });
});

test('a plan and a profile that arrive while the viewer types take away neither the place nor the words', async ({
    page,
    demo,
}) => {
    demo.without('profile.json', 'programme.json', 'lessons');
    await demo.open();
    await aboutOf(page).fill('How an order is paid');
    demo.write('profile.json', { about: 'Theirs.' });
    demo.write('programme.json', JSON.parse(readFileSync(join(ROOT, 'examples/demo/programme.json'), 'utf8')));
    await expect(viewsOf(page)).toHaveText(['Course', 'Code']);
    await expect(page.getByText('Answer now')).toBeHidden();
    await expect(page).toHaveURL(/#start$/);
    await expect(aboutOf(page)).toHaveValue('How an order is paid');
    await buttonOf(page, 'Save').click();
    await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible();
    expect(demo.read('profile.json')).toEqual({ about: 'How an order is paid' });
});

test('the viewer comes back to the lesson and the second they were at, unless they had watched it whole', async ({
    page,
    demo,
}) => {
    await demo.publish();
    await demo.open(WRITTEN);
    await positionOf(page).fill('15');
    const awayAndBack = async () => {
        await viewOf(page, 'Plan').click();
        await expect(page.getByRole('heading', { name: 'Your course' })).toBeVisible();
        await viewOf(page, 'Course').click();
    };
    await awayAndBack();
    await expect(page).toHaveURL(new RegExp(`#${WRITTEN}@15$`));
    await expect(positionOf(page)).toHaveValue('15');
    const watched = page.getByRole('checkbox', { name: 'Watched' });
    await watched.click();
    await expect(watched).toBeChecked();
    await awayAndBack();
    await expect(page).toHaveURL(new RegExp(`#${WRITTEN}$`));
});

test('the tab of the view the viewer is in takes nothing from them', async ({ page, demo }) => {
    await demo.publish();
    await demo.open(WRITTEN);
    const note = page.getByRole('textbox', { name: 'A note about this moment' });
    await note.fill('Not saved yet');
    await viewOf(page, 'Course').click();
    await expect(note).toHaveValue('Not saved yet');
});

test('a browser that keeps nothing for the page still shows it', async ({ page, demo }) => {
    await page.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
            get() {
                throw new DOMException('The operation is insecure.', 'SecurityError');
            },
        }),
    );
    await demo.publish();
    await demo.open(WRITTEN);
    await expect(stageOf(page)).toBeVisible();
    // It is remembered for as long as the page is open.
    await buttonOf(page, 'Hide the plan').click();
    await expect(rowOf(page, PLANNED)).toBeHidden();
});

test('an open course says that the server is gone, and no longer once it is back', async ({ page, install }) => {
    const { server, port, address, env } = await install('shop');
    await page.goto(`${address}/?course=shop#plan`);
    await expect(page.getByRole('heading', { name: 'Your course' })).toBeVisible();
    server.closeAllConnections();
    server.close();
    const notice = page.getByRole('alert').filter({ hasText: 'may be out of date' });
    await expect(notice).toBeVisible();
    const again = await serve(env, { port });
    await expect(notice).toBeHidden();
    again.server.closeAllConnections();
    again.server.close();
});

test('a page whose stream of events was down reads the course again when the stream is back', async ({
    page,
    demo,
}) => {
    // The stream ends after its hello and is opened again, as after a server that was away; it never says "changed".
    let opened = 0;
    await page.route('**/api/events*', (route) => {
        opened += 1;
        return route.fulfill({ contentType: 'text/event-stream', body: 'retry: 100\nevent: hello\ndata: {}\n\n' });
    });
    await demo.open('plan');
    await expect(page.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible();
    const plan = demo.read('programme.json');
    plan.modules[0].title = 'Orders, rewritten meanwhile';
    demo.write('programme.json', plan);
    const before = opened;
    await expect.poll(() => opened).toBeGreaterThan(before);
    await expect(page.getByRole('heading', { name: 'Orders, rewritten meanwhile' })).toBeVisible();
});

test('what changes while the course is read for the first time is shown', async ({ page, demo }) => {
    const told: string[] = [];
    page.on('console', (message) => told.push(message.text()));
    await page.addInitScript(() => {
        const { addEventListener } = EventSource.prototype;
        EventSource.prototype.addEventListener = function (this: EventSource, name: string, listener: () => void) {
            addEventListener.call(this, name, () => {
                listener();
                console.log(name);
            });
        } as typeof addEventListener;
    });
    const isRead = Promise.withResolvers<void>();
    await page.route(
        '**/api/state*',
        async (route) => {
            const response = await route.fetch();
            await expect.poll(() => told).toContain('hello');
            const plan = demo.read('programme.json');
            plan.modules[0].title = 'Orders, rewritten';
            demo.write('programme.json', plan);
            await expect.poll(() => told).toContain('changed');
            // The page may have given this reading up by now.
            await route.fulfill({ response }).catch(() => {});
            isRead.resolve();
        },
        { times: 1 },
    );
    await demo.open('plan');
    await isRead.promise;
    await expect(page.getByRole('heading', { name: 'Orders, rewritten' })).toBeVisible();
});

test('a reading of the course that is answered late does not replace a newer one', async ({ page, demo }) => {
    const retitle = (title: string) => {
        const plan = demo.read('programme.json');
        plan.modules[0].title = title;
        demo.write('programme.json', plan);
    };
    const titled = (title: string) => page.getByRole('heading', { name: title });
    await demo.open('plan');
    await expect(titled('Orders')).toBeVisible();
    const [held, release, answered] = [
        Promise.withResolvers<void>(),
        Promise.withResolvers<void>(),
        Promise.withResolvers<void>(),
    ];
    await page.route('**/api/state*', async (route) => {
        const response = await route.fetch();
        if ((await response.text()).includes('The earlier title')) {
            held.resolve();
            await release.promise;
            await route.fulfill({ response });
            return answered.resolve();
        }
        await route.fulfill({ response });
    });
    retitle('The earlier title');
    await held.promise;
    retitle('The later title');
    await expect(titled('The later title')).toBeVisible();
    // Whatever the page shows from here on is watched: the late answer must not come up even for a moment.
    await page.evaluate(() => {
        const look = () =>
            document.body.textContent.includes('The earlier title') && Object.assign(window, { wentBack: true });
        new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    release.resolve();
    await answered.promise;
    retitle('The last title');
    await expect(titled('The last title')).toBeVisible();
    expect(await page.evaluate(() => 'wentBack' in window)).toBe(false);
});

test('what the viewer says about themselves is given to the agent in their words; a save that fails keeps what they typed', async ({
    page,
    demo,
}) => {
    await demo.open('profile');
    await expect(aboutOf(page)).toHaveValue(/^I know JavaScript, HTTP and REST well\./);
    await page.route('**/api/profile*', (route) => route.abort());
    await aboutOf(page).fill('  I know SQL. Never show customer names.  ');
    await buttonOf(page, 'Save').click();
    await expect(page.getByRole('alert')).toContainText('could not be reached');
    await expect(aboutOf(page)).toHaveValue('  I know SQL. Never show customer names.  ');
    await page.unroute('**/api/profile*');
    await buttonOf(page, 'Save').click();
    await expect(page.getByText('Saved. Your agent looks at the course again.')).toBeVisible();
    expect(demo.read('profile.json')).toEqual({ about: 'I know SQL. Never show customer names.' });
    expect(readRequests(demo.c).map(({ kind }) => kind)).toEqual(['profile-changed']);
    await aboutOf(page).fill('I know SQL and Go.');
    await buttonOf(page, 'Save').click();
    await expect.poll(() => demo.read('profile.json')).toEqual({ about: 'I know SQL and Go.' });
});

test('what is said about oneself for the first time is not saved over what was said in another window', async ({
    page,
    demo,
}) => {
    demo.without('profile.json', 'programme.json', 'lessons');
    await demo.open('start');
    await aboutOf(page).fill('Mine.');
    demo.write('profile.json', { about: 'Said elsewhere.' });
    await expect(page.getByText('It now says: “Said elsewhere.”')).toBeVisible();
    await expect(aboutOf(page)).toHaveValue('Mine.');
    await buttonOf(page, 'Take that text').click();
    await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible();
    expect(demo.read('profile.json')).toEqual({ about: 'Said elsewhere.' });
});

test('what the agent wrote into the profile meanwhile is shown beside what the viewer typed, and the viewer decides', async ({
    page,
    demo,
}) => {
    await demo.open('profile');
    await aboutOf(page).fill('Mine.');
    demo.write('profile.json', { about: 'Theirs,\nin two lines.' });
    const notice = page.getByText('This was changed meanwhile.');
    await expect(notice).toBeVisible();
    // Read as it is seen: the lines it was written in are kept.
    expect(await notice.innerText()).toBe('This was changed meanwhile. It now says: “Theirs,\nin two lines.”');
    await expect(aboutOf(page)).toHaveValue('Mine.');
    await buttonOf(page, 'Take that text').click();
    await expect(aboutOf(page)).toHaveValue('Theirs,\nin two lines.');
    await aboutOf(page).fill('Both.');
    await buttonOf(page, 'Save').click();
    await expect.poll(() => demo.read('profile.json')).toEqual({ about: 'Both.' });
});
