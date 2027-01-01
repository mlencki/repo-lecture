// Films that earlier versions of the tool published, on the page of today.
import { join } from 'node:path';
import { changes, draw, filmsIn, jsonOf, OLD, wordsFile } from '../films.ts';
import { expect, test } from './test.ts';

for (const name of filmsIn(OLD))
    test(`${name} is drawn as it was`, async ({ page }) => {
        const film = join(OLD, name);
        expect(changes(jsonOf(wordsFile(film)), await draw(page, process.env.SERVED_AT ?? '', jsonOf(film)))).toEqual(
            [],
        );
    });
