import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { CourseState } from '../../shared/course/state.ts';
import { Refused } from '../../shared/refused.ts';
import { withFormatNumber } from '../../shared/stored.ts';
import type { Course } from '../course/course.ts';
import { readCourseState } from '../course/state/course-state.ts';
import { withLongLock } from '../files/lock.ts';
import { buildPage } from '../http/build-page.ts';
import { PAGE_POLICY } from '../http/page-headers.ts';
import { requirePublishedVersion } from '../lesson/versions.ts';
import { ENGINE } from '../paths.ts';
import { findSiteProblems } from './check.ts';
import { readPublishedFilm } from './films.ts';
import { describeSite, type SitePreview } from './preview.ts';
import { selectPublicFilm } from './public-film.ts';
import { selectPublicState } from './public-state.ts';

const DOCKERFILE = `# The site as an image that serves it on port 8080, not as root: docker build -t course . && docker run -p 8080:8080 course
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY public /usr/share/nginx/html
`;

function compressNarration(from: string, to: string): void {
    const { status, stderr, error } = spawnSync(
        'ffmpeg',
        ['-y', '-loglevel', 'error', '-i', from, '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', to],
        { encoding: 'utf8' },
    );
    if (status !== 0) throw new Error(`the voice could not be written: ${error?.message ?? stderr.trim()}`);
}

/** `shown`: what everybody can read in the site that was made. */
export async function writeSite(course: Course): Promise<{ dir: string; shown: SitePreview }> {
    const whole = readCourseState(course);
    const state = selectPublicState(whole);
    if (!state.lessons.length)
        throw new Refused('no lesson of this course has a film yet: a site shows only what can be watched');
    const problems = findSiteProblems(course, state);
    if (problems.length) throw new Refused(`the site was not made: ${problems.join('; ')}`);
    const shown = describeSite(course, whole);
    const dir = join(course.dir, 'site');
    const busy = 'the site of this course is being made by another command: wait until that has ended';
    return withLongLock(dir, busy, async () => ({ dir: await replaceSite(course, state, dir), shown }));
}

async function replaceSite(course: Course, state: CourseState, dir: string): Promise<string> {
    const out = join(dir, 'public');
    // A site that could not be made leaves the one before whole.
    const aside = join(dir, '.new');
    rmSync(aside, { recursive: true, force: true });
    try {
        await writeSiteFiles(course, state, aside);
        mkdirSync(out, { recursive: true });
        // Only what this writes is taken away: a file the owner put there, such as CNAME, stays.
        for (const name of readdirSync(aside)) {
            rmSync(join(out, name), { recursive: true, force: true });
            renameSync(join(aside, name), join(out, name));
        }
    } finally {
        rmSync(aside, { recursive: true, force: true });
    }
    writeFileSync(join(dir, 'Dockerfile'), DOCKERFILE);
    return out;
}

/** The host sends no policy, so the page carries it. What a course says can run nothing in it. */
const toSiteDocument = (html: string): string =>
    html
        .replace('<html', '<html data-site')
        .replace(
            '<head>',
            `<head>\n        <meta http-equiv="Content-Security-Policy" content="${PAGE_POLICY.join('; ')}" />`,
        );

async function writeSiteFiles(course: Course, state: CourseState, dir: string): Promise<void> {
    await writePage(dir);
    for (const { id } of state.lessons) writeLesson(course, id, join(dir, 'lessons', id));
    writeFileSync(join(dir, 'course.json'), JSON.stringify(state));
}

async function writePage(dir: string): Promise<void> {
    const { files } = await buildPage();
    for (const [name, content] of files) {
        mkdirSync(dirname(join(dir, name)), { recursive: true });
        writeFileSync(join(dir, name), name === 'index.html' ? toSiteDocument(content.toString()) : content);
    }
    copyFileSync(join(ENGINE, 'shared/themes/LICENCES.txt'), join(dir, 'licences/themes.txt'));
    for (const font of ['atkinson-hyperlegible', 'fira-code', 'sora']) {
        copyFileSync(join(ENGINE, `web/fonts/${font}-LICENSE.txt`), join(dir, `licences/${font}.txt`));
    }
}

function writeLesson(course: Course, id: string, dir: string): void {
    const film = readPublishedFilm(course, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'film.json'), JSON.stringify(withFormatNumber('film', selectPublicFilm(film))));
    if (film.narrated)
        compressNarration(join(requirePublishedVersion(course, id).dir, 'narration.wav'), join(dir, 'narration.m4a'));
}
