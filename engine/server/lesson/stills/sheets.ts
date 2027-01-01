import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { STAGE } from '../../../scenes/parts/room.ts';

export type LabelledPicture = { file: string; label: string };

const PICTURES_ON_A_SHEET = 12;

const STYLE = `
    body { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 16px; background: white }
    figure { margin: 0; font: bold 40px sans-serif }
    img { width: 100% }
`;

export async function writeSheets(page: Page, dir: string, pictures: LabelledPicture[]): Promise<string[]> {
    const sheet = await page.context().newPage();
    // A picture on it is two thirds as wide as its file.
    await sheet.setViewportSize({ width: 2 * STAGE.width, height: STAGE.height });
    const files: string[] = [];
    for (let from = 0; from < pictures.length; from += PICTURES_ON_A_SHEET) {
        const figures = pictures.slice(from, from + PICTURES_ON_A_SHEET).map(toFigure);
        await sheet.setContent(`<style>${STYLE}</style>${figures.join('')}`);
        const file = join(dir, `sheet-${files.length + 1}.png`);
        await sheet.screenshot({ path: file, fullPage: true });
        files.push(file);
    }
    return files;
}

function toFigure({ file, label }: LabelledPicture): string {
    const picture = `data:image/png;base64,${readFileSync(file, 'base64')}`;
    return `<figure><figcaption>${label}</figcaption><img src="${picture}"></figure>`;
}
