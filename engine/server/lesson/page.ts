// Stills and videos are taken from the page a viewer watches, so that they show what plays.
import { existsSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { type Browser, chromium, type Page } from 'playwright';
import { STAGE } from '../../scenes/parts/room.ts';
import { type Film, parseFilm } from '../../shared/lesson/film.ts';
import { MadeByNewerTool, Refused } from '../../shared/refused.ts';
import { THEMES } from '../../shared/themes/index.ts';
import type { Course } from '../course/course.ts';
import { singleCourse } from '../course/installation.ts';
import { readJson } from '../files/read.ts';
import { createBuiltFront } from '../http/front.ts';
import { createPageServer } from '../http/server.ts';
import { requirePublishedVersion } from './versions.ts';

type Options = {
    theme?: string;
    deviceScaleFactor?: number;
    draft?: boolean;
};

export async function withFilmPage<Result>(
    course: Course,
    id: string,
    { theme = 'stage', deviceScaleFactor = 1, draft = false }: Options,
    use: (page: Page, film: Film) => Promise<Result>,
): Promise<Result> {
    // The page would wait for ever for a film it cannot read, and draw in another theme for one it does not know.
    assertFilmCanBeRead(course, id, draft);
    if (!THEMES.some((each) => each.id === theme))
        throw new Refused(`there is no theme ${theme}: there are ${THEMES.map((each) => each.id).join(', ')}`);
    const server = await createPageServer(singleCourse(course), createBuiltFront);
    let browser: Browser | undefined;
    try {
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const { port } = server.address() as AddressInfo;
        // The container is the boundary around the browser; its own sandbox needs rights the container does not give.
        browser = await chromium.launch({ chromiumSandbox: false });
        const context = await browser.newContext({ viewport: STAGE, deviceScaleFactor });
        const page = await context.newPage();
        const frame = draft ? 'frame=draft' : 'frame';
        await page.goto(`http://127.0.0.1:${port}/?${frame}&theme=${encodeURIComponent(theme)}#${id}`);
        // Given as a function: a string would have to be evaluated, which the policy of the page forbids.
        await page.waitForFunction(() => window.__film !== undefined);
        return await use(page, (await page.evaluate('window.__film')) as Film);
    } finally {
        await browser?.close();
        server.close();
    }
}

function assertFilmCanBeRead(course: Course, id: string, draft: boolean): void {
    // Throws for what is no id of a lesson: it becomes part of paths and of an address.
    course.lessonFile(id);
    const dir = draft ? join(course.draftsDir, id) : requirePublishedVersion(course, id).dir;
    if (!existsSync(join(dir, 'film.json'))) throw new Refused(`${id} has no draft yet: prepare it first`);
    const film = readJson(join(dir, 'film.json'), `the film of ${id}`);
    try {
        parseFilm(film);
    } catch (error) {
        const problem = error instanceof MadeByNewerTool ? `was ${error.message}` : 'cannot be read';
        throw new Refused(`the film of ${id} ${problem}: ${draft ? 'prepare' : 'build'} it again`);
    }
}
