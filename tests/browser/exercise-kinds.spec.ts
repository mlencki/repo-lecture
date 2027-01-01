// Every kind of exercise can be answered, and what is kept of the answer is right.
import { KINDS } from '../../engine/scenes/schemas.ts';
import { ANSWERS, answersOf, choose, goOn, LESSON, played, press, progressOf, turnOf } from './exercise.ts';
import { expect, stageOf, test } from './test.ts';

const { rate, walk, explore } = KINDS;

for (const [kind, right, wrong] of ANSWERS)
    test(`${kind}: a right answer is kept as right and a wrong one as wrong, and the lesson goes on`, async ({
        page,
        demo,
    }) => {
        const scene = KINDS[kind].meta.example;
        await played(page, demo, [scene, null, scene, null]);
        await press(page, right);
        await expect.poll(() => answersOf(demo)).toEqual({ 1: true });
        await goOn(page);
        await expect(stageOf(page)).toHaveAttribute('data-segment', '3');
        await expect(turnOf(page)).toBeVisible();
        await press(page, wrong);
        await expect.poll(() => answersOf(demo)).toEqual({ 1: true, 3: false });
        await expect(turnOf(page)).toBeHidden();
    });

test('a rating is kept as what was said, and not as right or wrong', async ({ page, demo }) => {
    await played(page, demo, [rate.meta.example, null]);
    await choose(page, 'Not clear');
    await expect.poll(() => progressOf(demo).ratings).toEqual({ [LESSON]: { 1: 'unclear' } });
    expect(answersOf(demo)).toBeUndefined();
});

test('an exercise with nothing to judge is over when the viewer is through, and nothing is kept', async ({
    page,
    demo,
}) => {
    await played(page, demo, [walk.meta.example, null, explore.meta.example, null]);
    await press(page, ['Next step', 'Next step', 'Next step']);
    await goOn(page);
    await expect(stageOf(page)).toHaveAttribute('data-segment', '3');
    await expect(turnOf(page)).toBeVisible();
    await stageOf(page).getByRole('button', { name: explore.meta.example.nodes[0].label }).click();
    await expect(stageOf(page)).toContainText(explore.meta.example.nodes[0].text);
    await press(page, ['Go on']);
    await goOn(page);
    await expect(page.getByRole('checkbox', { name: 'Watched' })).toBeChecked();
    expect(progressOf(demo)).not.toHaveProperty('replies');
});
