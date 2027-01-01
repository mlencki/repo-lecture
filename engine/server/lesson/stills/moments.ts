import type { Page } from 'playwright';
import type { FilmSegment } from '../../../shared/lesson/film.ts';

// What comes in or moves takes 0.4 s, so a scene that rests looks the same twice.
const SECONDS_BETWEEN_LOOKS = 0.5;

type Look = {
    drawn: string;
    lit: number[];
};

/**
 * Where the scene rests without looking as at the end, and where something lights up; else the middle, if it
 * differs.
 */
export async function findMoments(page: Page, { start }: FilmSegment, end: number): Promise<number[]> {
    const atEnd = await lookAt(page, end);
    const { rests, lights } = await watchScene(page, start, end);
    const isResting = (time: number) =>
        rests.some((rest) => rest.time >= time && rest.time <= time + 2 * SECONDS_BETWEEN_LOOKS);
    const moments = [
        ...rests.filter(({ drawn }) => drawn !== atEnd.drawn).map(({ time }) => time),
        ...lights.filter((time) => !isResting(time)),
    ].sort((a, b) => a - b);
    if (moments.length) return moments;
    const middle = (start + end) / 2;
    return (await lookAt(page, middle)).drawn === atEnd.drawn ? [] : [middle];
}

async function watchScene(page: Page, start: number, end: number) {
    const rests: { time: number; drawn: string }[] = [];
    const lights: number[] = [];
    let before = await lookAt(page, start);
    for (let time = start + SECONDS_BETWEEN_LOOKS; time < end; time += SECONDS_BETWEEN_LOOKS) {
        const now = await lookAt(page, time);
        if (now.drawn === before.drawn && now.drawn !== rests.at(-1)?.drawn) rests.push({ time, drawn: now.drawn });
        if (now.lit.some((element) => !before.lit.includes(element))) lights.push(time);
        before = now;
    }
    return { rests, lights };
}

async function lookAt(page: Page, time: number): Promise<Look> {
    await page.evaluate((at) => window.__setTime(at), time);
    return page.locator('[data-stage] > .scene *').evaluateAll((elements) => ({
        drawn: elements[0]?.parentElement?.innerHTML ?? '',
        lit: elements.flatMap((element, index) =>
            Number(element.style.opacity) > 0.5 || element.matches('[data-lit=true], [data-now=true]') ? [index] : [],
        ),
    }));
}
