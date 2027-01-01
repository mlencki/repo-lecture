import { dirname, join } from 'node:path';
import type { Page } from 'playwright/test';
import { STAGE } from '../../engine/scenes/parts/room.ts';
import { KINDS } from '../../engine/scenes/schemas.ts';
import { loadCourse } from '../../engine/server/course/course.ts';
import { buildExamplesFilm } from '../../engine/server/lesson/examples.ts';
import { buildFilm } from '../../engine/server/lesson/film/build-film.ts';
import { lessonIds, readLesson } from '../../engine/server/lesson/read-lessons.ts';
import { type Film, type FilmSegment, parseFilm, stillTime } from '../../engine/shared/lesson/film.ts';
import { ANSWERS, LESSON, played, press } from '../browser/exercise.ts';
import { expect, stageOf, test } from '../browser/test.ts';
import { filmsIn, jsonOf, OLD } from '../films.ts';
import { ROOT } from '../installation.ts';

const EXAMPLES = '00-00-every-scene';

/** So many segments to a test, so that a long film is drawn by several browsers at once. */
const PART = 12;

/** The times at which a segment is drawn: while its scene comes and moves on, when it stands, and at its very end. */
const momentsOf = (segment: FilmSegment) => [
    segment.start + 0.1,
    segment.start + 0.3,
    segment.start + 0.7,
    (segment.start + stillTime(segment)) / 2,
    stillTime(segment),
    segment.end - 0.02,
];

/** What a segment is called among the pictures. In the film of the examples a new kind moves the numbers of the others. */
function placeOf({ id, segments }: Film, index: number): string {
    const { scene, keeps } = segments[index];
    if (id === EXAMPLES) return `${scene.type}${keeps ? '-kept' : ''}`;
    return `${String(index + 1).padStart(3, '0')}-${scene.type}`;
}

async function compare(page: Page, name: string, film: Film, from: number) {
    await page.setViewportSize(STAGE);
    await page.route('**/api/lessons/*/film*', (route) => route.fulfill({ json: film }));
    await page.goto(`${process.env.SERVED_AT}/?frame#${film.id}`);
    await page.waitForFunction(() => window.__film !== undefined);
    await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
    for (const [index, segment] of film.segments.entries()) {
        if (index < from || index >= from + PART) continue;
        for (const [moment, time] of momentsOf(segment).entries()) {
            await page.evaluate((at) => window.__setTime(at), time);
            expect.soft(await page.screenshot()).toMatchSnapshot(`${name}-${placeOf(film, index)}-${moment}.png`);
        }
    }
}

// Half the pixels each way: everything on the stage is placed as in full size, and a picture takes a quarter of the time.
test.use({ deviceScaleFactor: 0.5 });

const shop = loadCourse('demo', join(ROOT, 'examples/demo'), join(ROOT, 'examples/demo/target'));
const films: [name: string, Film][] = [
    ...filmsIn(OLD).map((file): [string, Film] => [dirname(file), parseFilm(jsonOf(join(OLD, file)))]),
    ['examples', await buildExamplesFilm()],
    ...(await Promise.all(
        lessonIds(shop).map(async (id): Promise<[string, Film]> => [id, await buildFilm(shop, readLesson(shop, id))]),
    )),
];

for (const [name, film] of films)
    for (let from = 0; from < film.segments.length; from += PART)
        test(`${name} from ${from + 1}`, async ({ page }) => compare(page, name, film, from));

for (const [kind, , wrong] of ANSWERS)
    test(`${kind} answered wrong`, async ({ page, demo }) => {
        await played(page, demo, [KINDS[kind].meta.example, null]);
        expect.soft(await stageOf(page).screenshot()).toMatchSnapshot(`${LESSON}-${kind}-asked.png`);
        for (const [index, name] of wrong.entries()) {
            await press(page, [name]);
            await page.clock.runFor(1000);
            expect.soft(await stageOf(page).screenshot()).toMatchSnapshot(`${LESSON}-${kind}-${index}.png`);
        }
    });
