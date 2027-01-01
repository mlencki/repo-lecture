// A lesson made of exercises, and what the viewer does in one.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright/test';
import { KINDS, type Scene } from '../../engine/scenes/schemas.ts';
import { buttonOf, type Demo, expect, stageOf } from './test.ts';

/** After the lessons of the demo: a recall scene names one of them as the earlier lesson. */
export const LESSON = '01-03-made-for-a-test';

/** Writes a lesson of these scenes, one to a segment; at `null` the scene before stays, as when its answer is said. */
export function write(demo: Pick<Demo, 'write'>, scenes: ({ type: Scene['type'] } | null)[]): void {
    const segments = scenes.map((scene) => ({
        say: 'This sentence is only here to give the scene its time on the stage.',
        ...(scene && { scene }),
        general: true,
    }));
    demo.write(`lessons/${LESSON}.json`, {
        id: LESSON,
        module: 'Module 1 · Orders',
        title: 'A lesson made for a test',
        segments,
    });
}

const { steps } = KINDS.order.meta.example;
const [one, two, ...rest] = KINDS.match.meta.example.pairs;
const others = rest.flatMap(({ left, right }) => [left, right]);

/** What the viewer presses in the example of a kind to answer it right, and what to answer it wrong. */
export const ANSWERS: (readonly [kind: keyof typeof KINDS, right: string[], wrong: string[]])[] = [
    ['quiz', ['An error with status 422'], ['An order with no items']],
    ['predict', ['An order with a total of 18'], ['An order with a total of 15']],
    ['fill', ['payments.charge'], ['orders.create']],
    ['branch', ['Answer 422'], ['Answer 201']],
    ['spot', ['Line 7'], ['Line 10']],
    ['order', [...steps, 'Check the order'], [...steps.toReversed(), 'Check the order']],
    [
        'match',
        [one.left, one.right, two.left, two.right, ...others, 'Check the pairs'],
        [one.left, two.right, two.left, one.right, ...others, 'Check the pairs'],
    ],
    ['recall', ['Show the answer', 'I remember'], ['Show the answer', 'I forgot']],
];

/** Presses these one after another. A letter may stand before the name of an option. */
export async function press(page: Page, names: string[]) {
    for (const name of names)
        await stageOf(page)
            .getByRole('button', { name: new RegExp(`${RegExp.escape(name)}$`) })
            .click();
}

/** Plays a lesson of these scenes until the first of them waits for the viewer. */
export async function played(page: Page, demo: Demo, scenes: Parameters<typeof write>[1]) {
    write(demo, scenes);
    await demo.publish(LESSON);
    await page.clock.install();
    await demo.open(LESSON);
    await buttonOf(page, 'Play').click();
    await goOn(page);
    await expect(turnOf(page)).toBeVisible();
}

/** Lets a lesson that plays go on by five minutes in one step: to what stops it, or to its end. The clock of the page must be installed. */
export async function goOn(page: Page): Promise<void> {
    await expect(buttonOf(page, 'Pause')).toBeVisible();
    await page.clock.fastForward(5 * 60_000);
}

/** What stands under the picture while an exercise waits. */
export const turnOf = (page: Page) => page.getByText('Your turn: answer on the picture.');
export const choose = (page: Page, option: string) => stageOf(page).getByRole('button', { name: option }).click();
/** What is kept of the viewer; nothing before the first thing is. */
export const progressOf = (demo: Demo) =>
    existsSync(join(demo.dir, 'progress.json')) ? demo.read('progress.json') : {};
/** How the answers to the lesson were judged, by the number of the segment. */
export const answersOf = (demo: Demo) => progressOf(demo).replies?.[LESSON];
