import { existsSync } from 'node:fs';
import { stageLines } from '../../../scenes/code/layout.ts';
import type { Extras, Source } from '../../../scenes/hooks.ts';
import { Refused } from '../../../shared/refused.ts';
import type { Course } from '../../course/course.ts';
import { readTargetPicture, readTargetText } from '../../target/read-file.ts';
import { readLesson } from '../read-lessons.ts';
import { measureCodeTiles } from './code-tiles.ts';
import { measureHistory } from './path-history.ts';

export function createFilmSource(course: Course): Source {
    return {
        linesOf(file) {
            const { text, refused } = readTargetText(course.target, file);
            if (text === undefined) throw new Refused(refused);
            return stageLines(text);
        },
        pictureOf(file) {
            const { picture, refused } = readTargetPicture(course.target, file);
            if (!picture) throw new Refused(refused);
            return picture;
        },
        historyOf: (path) => measureHistory(course.target, path),
        mapOf: (folder) => measureCodeTiles(course.target, folder),
        titleOf(lesson) {
            try {
                return existsSync(course.lessonFile(lesson)) ? readLesson(course, lesson).title : undefined;
            } catch {
                return undefined;
            }
        },
    };
}

/** Without prototypes, as for the code of a film. */
export const createExtras = (): Extras => ({
    earlier: Object.create(null),
    shapes: Object.create(null),
    uses: Object.create(null),
    pictures: Object.create(null),
    histories: Object.create(null),
    maps: Object.create(null),
});
