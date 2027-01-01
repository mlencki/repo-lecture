// The code as the agent understood it: what the viewer can ask for there.
import { readRequests } from '../../engine/server/course/queue/request-files.ts';
import { buttonOf, expect, test } from './test.ts';

test('from the code the viewer asks for a plan and for a closer look at a part, and follows a journey', async ({
    page,
    demo,
}) => {
    demo.without('programme.json');
    await demo.open('code');
    await buttonOf(page, 'Looks right, make a plan').click();
    await expect.poll(() => readRequests(demo.c)).toMatchObject([{ kind: 'revise-programme' }]);
    const parts = page.getByRole('navigation', { name: 'The code' });
    await parts.getByRole('link', { name: 'Orders' }).click();
    await buttonOf(page, 'Study this part closer').click();
    await expect(parts.getByRole('link', { name: 'Orders' })).toContainText('in line');
    expect(readRequests(demo.c).at(-1)).toMatchObject({ kind: 'refresh-map', module: 'orders' });
    const [journey] = demo.read('map.json').flows;
    await page.getByRole('main').getByRole('link', { name: journey.name }).click();
    await expect(page.getByRole('heading', { name: 'Journeys' })).toBeVisible();
    await expect(page.getByText(journey.steps[0].about)).toBeVisible();
});
