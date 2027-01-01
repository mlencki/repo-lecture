import { stageLines } from '../../../scenes/code/layout.ts';
import type { Asked } from '../../../scenes/hooks.ts';
import type { Course } from '../../course/course.ts';
import { readReadableDocument } from '../../course/documents.ts';
import { gitOutput } from '../../target/git.ts';
import { type Picture, readTargetPicture, readTargetText } from '../../target/read-file.ts';
import { privateKeyLines } from '../../target/secrets.ts';
import { resolveVisibleFile } from '../../target/visible-file.ts';
import { listCodeFiles } from '../film/code-tiles.ts';
import { listCommits } from '../film/path-history.ts';
import { lessonIds } from '../read-lessons.ts';

export type TargetReader = Asked & {
    pictureOf(file: string): Picture | undefined;
    /** The key may begin above them. */
    isPrivateKey(file: string, first: number, last: number): boolean;
    hasCommit(commit: string): boolean;
};

export function createTargetReader({ course, lessonId }: { course: Course; lessonId: string }): TargetReader {
    const { target } = course;
    const readText = rememberByPath((file) => {
        const { text, refused } = readTargetText(target, file);
        return text === undefined
            ? { linesOrRefusal: refused, keys: [] }
            : { linesOrRefusal: stageLines(text), keys: privateKeyLines(text) };
    });
    const readPicture = rememberByPath((file) => readTargetPicture(target, file));
    return {
        // Nothing is opened for this: a secrets file is not read even to count its lines.
        refusals: (paths, { allowFolders } = { allowFolders: false }) =>
            paths.flatMap((path) => resolveVisibleFile(target, path, { allowFolders }).refused ?? []),
        linesOf: (file) => readText(file).linesOrRefusal,
        pictureOf: (file) => readPicture(file).picture,
        pictureRefusal: (file) => readPicture(file).refused ?? null,
        commitsOf: rememberByPath((path) => listCommits(target, path)),
        codeIn: rememberByPath((folder) => listCodeFiles(target, folder).map(({ file }) => file)),
        isEarlier: (id) => isEarlierLesson(course, id, lessonId),
        isPrivateKey: (file, first, last) => readText(file).keys.some(([from, to]) => from <= last && to >= first),
        hasCommit: (commit) => gitOutput(target, 'rev-parse', '--verify', '--quiet', `${commit}^{commit}`) !== null,
    };
}

function rememberByPath<Answer>(ask: (path: string) => Answer): (path: string) => Answer {
    const answers = new Map<string, Answer>();
    return (path) => {
        const known = answers.get(path);
        if (known !== undefined) return known;
        const answer = ask(path);
        answers.set(path, answer);
        return answer;
    };
}

function isEarlierLesson(course: Course, id: string, than: string): boolean {
    if (!lessonIds(course).includes(id)) return false;
    const plan = readReadableDocument(course, 'programme');
    const planned = (plan?.modules ?? []).flatMap(({ lessons }) => lessons.map((lesson) => lesson.id));
    const [place, otherPlace] = [planned.indexOf(id), planned.indexOf(than)];
    return place >= 0 && otherPlace >= 0 ? place < otherPlace : id < than;
}
