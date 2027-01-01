import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { type Film, type FilmSegment, stillTime } from '../../shared/lesson/film.ts';
import type { Course } from '../course/course.ts';
import { withLongLock } from '../files/lock.ts';
import { withFilmPage } from './page.ts';
import { findCutElements } from './stills/cut-elements.ts';
import { findMoments } from './stills/moments.ts';
import { type LabelledPicture, writeSheets } from './stills/sheets.ts';

export type Still = {
    segmentNumber: number;
    earlierPictures: string[];
    endPicture: string;
    cutElements: string[];
};

export function takeStills(course: Course, id: string, theme?: string): Promise<{ taken: Still[]; sheets: string[] }> {
    const dir = join(course.draftsDir, id, 'stills');
    const busy = `the stills of ${id} are being taken by another command: wait until that has ended`;
    return withFilmPage(course, id, { theme, deviceScaleFactor: 0.5, draft: true }, (page, film) =>
        withLongLock(dir, busy, () => photographFilm(page, film, dir)),
    );
}

async function photographFilm(page: Page, film: Film, dir: string): Promise<{ taken: Still[]; sheets: string[] }> {
    for (const picture of readdirSync(dir).filter((name) => name.endsWith('.png'))) rmSync(join(dir, picture));
    const taken: Still[] = [];
    const pictures: LabelledPicture[] = [];
    for (const [index, segment] of film.segments.entries()) {
        const { still, pictures: shots } = await photographSegment(page, segment, { number: index + 1, dir });
        taken.push(still);
        pictures.push(...shots);
    }
    return { taken, sheets: await writeSheets(page, dir, pictures) };
}

async function photographSegment(
    page: Page,
    segment: FilmSegment,
    { number, dir }: { number: number; dir: string },
): Promise<{ still: Still; pictures: LabelledPicture[] }> {
    const name = String(number).padStart(2, '0');
    const end = stillTime(segment);
    const moments = await findMoments(page, segment, end);
    const shots = [...moments.map((time, index) => ({ time, name: `${name}-${index + 1}` })), { time: end, name }];
    const pictures: LabelledPicture[] = [];
    const cut = new Set<string>();
    for (const shot of shots) {
        const file = join(dir, `${shot.name}.png`);
        await page.evaluate((time) => window.__setTime(time), shot.time);
        await page.screenshot({ path: file });
        for (const element of await findCutElements(page)) cut.add(element);
        pictures.push({ file, label: `${shot.name} · ${(shot.time - segment.start).toFixed(1)} s` });
    }
    const files = pictures.map(({ file }) => file);
    return {
        still: {
            segmentNumber: number,
            earlierPictures: files.slice(0, -1),
            endPicture: files.at(-1) as string,
            cutElements: [...cut],
        },
        pictures,
    };
}
