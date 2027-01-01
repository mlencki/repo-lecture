// A version is put in place in one step: a viewer never meets half a lesson, and goes on with the one they started.

import {
    cpSync,
    existsSync,
    mkdirSync,
    readFileSync,
    renameSync,
    rmSync,
    statSync,
    utimesSync,
    writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import type { Film } from '../../shared/lesson/film.ts';
import { Refused } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { forgetReplies } from '../course/progress.ts';
import { createId } from '../files/ids.ts';
import { withCourseLock } from '../files/lock.ts';
import { versionNumbersIn } from '../files/read.ts';
import { writeFileAtomically } from '../files/write.ts';

export const NARRATION_FILES = ['narration.wav', 'timeline.json'];
const versionsDir = (course: Course, id: string) => join(course.dir, 'versions', id);
export const versionDir = (course: Course, id: string, version: number) =>
    join(versionsDir(course, id), String(version));

const versionNumbers = (course: Course, id: string): number[] => versionNumbersIn(versionsDir(course, id));

/** Earlier versions of the tool could leave a folder half made. */
export const watchableVersions = (course: Course, id: string): number[] =>
    versionNumbers(course, id).filter((version) => existsSync(join(versionDir(course, id, version), 'film.json')));

type PublishedVersion = { version: number; dir: string; madeAtMs: number };

export function publishedVersion(course: Course, id: string): PublishedVersion | undefined {
    const version = watchableVersions(course, id).at(-1);
    if (version === undefined) return undefined;
    const dir = versionDir(course, id, version);
    return { version, dir, madeAtMs: statSync(join(dir, 'film.json')).mtimeMs };
}

export function requirePublishedVersion(course: Course, id: string): PublishedVersion {
    const published = publishedVersion(course, id);
    if (!published) throw new Refused(`${id} is not published yet: build it first`);
    return published;
}

type BuiltLesson = { id: string; text: string; film: Film; dir: string };

/** Nothing changed: no new version. */
export function publish(course: Course, { id, text, film, dir }: BuiltLesson): number {
    const current = publishedVersion(course, id);
    if (current && holdsText(current.dir, text) && isSameFilm(current, film)) {
        utimesSync(join(current.dir, 'film.json'), new Date(), new Date());
        return current.version;
    }
    return addVersion(course, id, film, (versionFolder) => {
        writeFileSync(join(versionFolder, 'lesson.json'), text);
        for (const name of film.narrated ? NARRATION_FILES : []) cpSync(join(dir, name), join(versionFolder, name));
    });
}

const isSameFilm = ({ dir, version }: PublishedVersion, film: Film): boolean =>
    readFileSync(join(dir, 'film.json'), 'utf8') === JSON.stringify({ ...film, version });

/** A text that is in no version is lost when it is written over. */
const isTextKept = (course: Course, id: string, text: string): boolean =>
    watchableVersions(course, id).some((version) => holdsText(versionDir(course, id, version), text));

function holdsText(dir: string, text: string): boolean {
    const file = join(dir, 'lesson.json');
    return existsSync(file) && readFileSync(file, 'utf8') === text;
}

function addVersion(course: Course, id: string, film: object, fill: (dir: string) => void): number {
    const aside = join(versionsDir(course, id), `.${createId()}`);
    mkdirSync(aside, { recursive: true });
    try {
        // Copied before the lock is taken: a recording may be long and the disk slow.
        fill(aside);
        return withCourseLock(course.dir, () => {
            const version = (versionNumbers(course, id).at(-1) ?? 0) + 1;
            writeFileSync(join(aside, 'film.json'), JSON.stringify({ ...film, version }));
            renameSync(aside, versionDir(course, id, version));
            forgetReplies(course, id);
            return version;
        });
    } catch (error) {
        rmSync(aside, { recursive: true, force: true });
        throw error;
    }
}

/** Its text becomes the lesson's again too, unless the agent is writing one that no version keeps. */
export function restoreVersion(course: Course, id: string, version: number): number {
    const file = course.lessonFile(id);
    if (!watchableVersions(course, id).includes(version)) throw new Refused(`${id} has no version ${version}`);
    const oldDir = versionDir(course, id, version);
    if (!existsSync(file) || isTextKept(course, id, readFileSync(file, 'utf8'))) {
        mkdirSync(course.lessonsDir, { recursive: true });
        writeFileAtomically(file, readFileSync(join(oldDir, 'lesson.json'), 'utf8'));
    }
    const film = JSON.parse(readFileSync(join(oldDir, 'film.json'), 'utf8'));
    return addVersion(course, id, film, (dir) => cpSync(oldDir, dir, { recursive: true }));
}

export function publishFilmWithoutVersion(course: Course, id: string): void {
    if (publishedVersion(course, id)) return;
    const dir = join(course.buildDir, id);
    const [filmFile, lessonFile] = [join(dir, 'film.json'), course.lessonFile(id)];
    if (!existsSync(filmFile) || !existsSync(lessonFile)) return;
    const film = JSON.parse(readFileSync(filmFile, 'utf8'));
    publish(course, { id, text: readFileSync(lessonFile, 'utf8'), film, dir });
}
