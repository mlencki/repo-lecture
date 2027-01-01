// The agent on the page: what it does, what it asks, and what the viewer is told when it is not there.
import { utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright/test';
import { openInstallation } from '../../engine/server/course/installation.ts';
import { addRequest } from '../../engine/server/course/queue/add.ts';
import { recordAgentSeen } from '../../engine/server/course/queue/agent-presence.ts';
import { readRequests } from '../../engine/server/course/queue/request-files.ts';
import {
    answerAgentQuestion,
    askViewer,
    claimNextRequest,
    closeRequest,
    reportProgress,
} from '../../engine/server/course/queue/work.ts';
import { buttonOf, expect, PLANNED, positionOf, rowOf, test } from './test.ts';

const LESSON = '02-01-the-application';
const LINE = 'Use https://github.com/mlencki/repo-lecture on this project.';
/** What the bar says of the agent; pressed, it opens. */
const agentOf = (page: Page, says: string | RegExp = /^Your agent: ./) =>
    page.getByRole('banner').getByText(says, { exact: true });

test('the bar says what the agent is doing, and opens into what waits and what ended', async ({ page, demo }) => {
    const { c } = demo;
    addRequest(c, { kind: 'write-lesson', lesson: LESSON });
    addRequest(c, { kind: 'revise-programme', comment: 'More about carts.' });
    await demo.open('plan');
    await expect(agentOf(page, 'Your agent: Not connected, 2 in line')).toBeVisible();
    recordAgentSeen(c);
    const first = claimNextRequest(c)?.ticket ?? '';
    await expect(
        agentOf(page, /^Your agent: (Making “One route and what starts it”|A change of the plan)$/),
    ).toBeVisible();
    await agentOf(page).click();
    const work = page.getByRole('banner');
    reportProgress(c, first, 'Reading src/routes.js');
    await expect(work.getByText('Reading src/routes.js. 1 more in line.')).toBeVisible();
    closeRequest(c, first, 'failed', 'The route is not in the project.');
    await expect(work.getByRole('heading', { name: 'Before that' })).toBeVisible();
    await expect(work.getByText('The route is not in the project.')).toBeVisible();
    await work.getByRole('button', { name: /^Cancel/ }).click();
    await expect.poll(() => readRequests(c).filter(({ state }) => state === 'waiting')).toEqual([]);
    await expect(agentOf(page, 'Your agent: Ready')).toBeVisible();
});

test('a lesson that could not be made says why where it stands, and is tried again with a press', async ({
    page,
    demo,
}) => {
    await demo.open(LESSON);
    addRequest(demo.c, { kind: 'write-lesson', lesson: LESSON });
    closeRequest(demo.c, claimNextRequest(demo.c)?.ticket ?? '', 'failed', 'The route is not in the project.');
    const screen = page.getByRole('region', { name: 'How far it is' });
    await expect(screen).toContainText('Could not be made');
    await expect(screen).toContainText('The route is not in the project.');
    await screen.getByRole('button', { name: /^Try again/ }).click();
    await expect(screen).toContainText('Next in line');
});

test('what is typed for the agent stays while the viewer goes from one view to another', async ({ page, demo }) => {
    await demo.publish();
    addRequest(demo.c, { kind: 'write-lesson', lesson: LESSON });
    askViewer(demo.c, claimNextRequest(demo.c)?.ticket ?? '', 'Which of the two routes?');
    await demo.open('plan');
    const answer = page.getByRole('textbox', { name: 'Which of the two routes?' });
    await answer.fill('The first');
    await page.getByRole('link', { name: 'Course', exact: true }).click();
    await expect(positionOf(page)).toBeVisible();
    await expect(answer).toHaveValue('The first');
});

test('a question of the agent stands over every view until it is answered, and what was typed for one is not left for the next', async ({
    page,
    demo,
}) => {
    const { c } = demo;
    const asks = (lesson: string, text: string) => {
        addRequest(c, { kind: 'write-lesson', lesson });
        return askViewer(c, claimNextRequest(c)?.ticket ?? '', text).id;
    };
    await demo.open('plan');
    const first = asks(LESSON, 'Which of the two routes?\n1. The one for orders\n2. The one for carts');
    const field = page.getByRole('textbox', { name: /^Which of the two routes/ });
    await expect(field).toBeVisible();
    await expect(agentOf(page, 'Your agent: Needs your answer')).toBeVisible();
    // It is read in the lines the agent wrote it in.
    expect(await page.getByText('Which of the two routes?').filter({ visible: true }).innerText()).toBe(
        'Which of the two routes?\n1. The one for orders\n2. The one for carts',
    );
    // The lesson it is about leads to the field.
    await rowOf(page, LESSON)
        .getByRole('button', { name: /^Answer/ })
        .click();
    await expect(field).toBeFocused();
    await demo.open('code');
    await field.fill('The second one');
    asks(PLANNED, 'May the names of customers be shown?');
    // The first is answered in another tab.
    answerAgentQuestion(c, first, 'The first one.');
    const next = page.getByRole('textbox', { name: 'May the names of customers be shown?' });
    await expect(next).toHaveValue('');
    await next.fill('No.');
    await buttonOf(page, 'Answer').click();
    await expect(next).toBeHidden();
    expect([claimNextRequest(c), claimNextRequest(c)].map((work) => [work?.lesson, work?.answer]).sort()).toEqual([
        [PLANNED, 'No.'],
        [LESSON, 'The first one.'],
    ]);
});

test('a second question about the same lesson starts with an empty field', async ({ page, demo }) => {
    const { c } = demo;
    addRequest(c, { kind: 'write-lesson', lesson: LESSON });
    const { id } = askViewer(c, claimNextRequest(c)?.ticket ?? '', 'Which of the two routes?');
    await demo.open('plan');
    await page.getByRole('textbox', { name: 'Which of the two routes?' }).fill('The second one');
    // The first is answered in another tab, and the agent asks on.
    answerAgentQuestion(c, id, 'The first one.');
    askViewer(c, claimNextRequest(c)?.ticket ?? '', 'With the names of customers?');
    await expect(page.getByRole('textbox', { name: 'With the names of customers?' })).toHaveValue('');
});

test('an agent that is not there, or has been silent for long, is said with the line that connects one', async ({
    page,
    demo,
}) => {
    const { c, dir } = demo;
    await demo.open('plan');
    const line = page.getByRole('banner').getByText(LINE);
    await agentOf(page, 'Your agent: Not connected').click();
    await expect(line).toBeVisible();
    recordAgentSeen(c);
    await expect(line).toBeHidden();
    addRequest(c, { kind: 'write-lesson', lesson: LESSON });
    const file = join(dir, 'queue/working', `${claimNextRequest(c)?.id}.json`);
    const then = new Date(Date.now() - 20 * 60_000);
    utimesSync(file, then, then);
    await page.reload();
    await agentOf(page, 'Your agent: Quiet for 20 minutes').click();
    await expect(line).toBeVisible();
});

test('a new version of the tool is offered and never taken: the viewer says yes, and their agent brings it', async ({
    page,
    install,
}) => {
    const { root, env, address } = await install('demo');
    writeFileSync(join(root, 'courses/.update'), 'newer\n');
    await page.goto(`${address}/?course=demo#plan`);
    await agentOf(page).click();
    const offer = page.getByText('A new version of repo-lecture is out.');
    await expect(offer).toBeVisible();
    const c = openInstallation(env).open('demo');
    expect(readRequests(c)).toEqual([]);
    await buttonOf(page, 'Update').click();
    await expect(offer).toBeHidden();
    expect(readRequests(c).map(({ kind }) => kind)).toEqual(['update-tool']);
});
