// The page of an application can be sketched from its code, or made up as an example: the label says which.
import { KINDS } from '../../engine/scenes/schemas.ts';
import { LESSON, write } from './exercise.ts';
import { expect, stageOf, test } from './test.ts';

const fromCode = KINDS.screen.meta.example;
const madeUp = {
    ...fromCode,
    items: fromCode.items.map(({ id, kind, label, x, y, w, h }) => ({ id, kind, label, x, y, w, h })),
};

for (const [name, scene, label] of [
    ['with lines of code', fromCode, 'a sketch, drawn from the code'],
    ['without a line of code', madeUp, 'a sketch'],
] as const)
    test(`a page ${name} is labelled "${label}"`, async ({ page, demo }) => {
        write(demo, [scene as typeof fromCode]);
        await demo.publish(LESSON);
        await page.goto(demo.addressOf(LESSON, '&frame'));
        await expect(stageOf(page).getByText('a sketch')).toHaveText(label);
    });
