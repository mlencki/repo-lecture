// What the browser tests stand on: a course of its own for each, on the page as the viewer has it. A test finds things
// by role, label and text; the only other marks it may use are `data-lesson`, and `data-stage` with its `data-segment`.
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, expect, type Locator, type Page } from 'playwright/test';
import type { Course } from '../../engine/server/course/course.ts';
import { openInstallation } from '../../engine/server/course/installation.ts';
import { addDemo, type Env, emptyFolder, envOf, publish, serve } from '../installation.ts';

export { expect };

/** A lesson of the demo that is written, and one that is only planned. */
export const WRITTEN = '01-01-an-order';
export const PLANNED = '01-03-payments';

/** A copy of the demo on the page. A test may change its files before it opens it, and after. */
export type Demo = {
    c: Course;
    dir: string;
    /** Opens the course at a view or a lesson. */
    open(place?: string): Promise<void>;
    /** The address of a place in the course, with more to its query. */
    addressOf(place: string, query?: string): string;
    /** Gives a lesson to the viewer, as it is written now. */
    publish(lesson?: string): ReturnType<typeof publish>;
    read(file: string): any;
    write(file: string, value: unknown): void;
    without(...files: string[]): void;
};

export type Installed = { root: string; env: Env; address: string } & Awaited<ReturnType<typeof serve>>;

export const test = base.extend<{ demo: Demo; install: (...names: string[]) => Promise<Installed> }>({
    // An error the page threw fails the test it was thrown in.
    page: async ({ page }, use) => {
        const thrown: Error[] = [];
        page.on('pageerror', (error) => thrown.push(error));
        await use(page);
        expect(thrown).toEqual([]);
    },
    demo: async ({ page }, use) => {
        const [root, address] = [process.env.SERVED_ROOT ?? '', process.env.SERVED_AT ?? ''];
        const id = `demo-${randomUUID()}`;
        const { dir, target } = addDemo(root, id);
        const c = openInstallation(envOf(root)).open(id);
        const addressOf = (place: string, query = '') => `${address}/?course=${id}${query}#${place}`;
        await use({
            c,
            dir,
            addressOf,
            async open(place = '') {
                await page.goto(addressOf(place));
                await expect(page.getByRole('navigation', { name: 'Parts of the course' })).toBeVisible();
            },
            publish: (lesson = WRITTEN) => publish(c, lesson),
            read: (file) => JSON.parse(readFileSync(join(dir, file), 'utf8')),
            write: (file, value) => writeFileSync(join(dir, file), JSON.stringify(value)),
            without(...files) {
                for (const file of files) rmSync(join(dir, file), { recursive: true });
            },
        });
        await page.close();
        for (const made of [dir, target]) rmSync(made, { recursive: true, force: true });
    },
    // An installation of its own, for what is about all the courses there are.
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads from the pattern which fixtures are needed
    install: async ({}, use) => {
        const ends: (() => void)[] = [];
        await use(async (...names) => {
            const { dir: root, remove } = emptyFolder('installed');
            mkdirSync(join(root, 'courses'));
            for (const name of names) addDemo(root, name);
            const env = envOf(root);
            const served = await serve(env);
            ends.push(() => served.server.close(), remove);
            return { root, env, address: `http://127.0.0.1:${served.port}`, ...served };
        });
        for (const end of ends) end();
    },
});

/** The line of a lesson in the plan. */
export const rowOf = (page: Page, lesson: string) => page.locator(`[data-lesson="${lesson}"]`);
/** The smallest part of the page that holds all of these: what stands together is found without a name for it. */
export const together = (page: Page, ...held: Locator[]) =>
    held.reduce((parts, each) => parts.filter({ has: each }), page.locator('*')).last();
/** Leaves the page, so that the next address is opened anew: one that differs only after the # does not load the page again. */
export const leave = (page: Page) => page.goto('about:blank');
export const stageOf = (page: Page) => page.locator('[data-stage]');
/** Where the lesson is, in seconds. */
export const positionOf = (page: Page) => page.getByRole('slider', { name: 'Position' });
export const secondsOf = async (page: Page) => Number(await positionOf(page).inputValue());
export const buttonOf = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const aboutOf = (page: Page) => page.getByRole('textbox', { name: 'About you and this course' });
