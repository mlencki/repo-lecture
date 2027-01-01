import { existsSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright';
import type { Film } from '../../shared/lesson/film.ts';
import type { Course } from '../course/course.ts';
import { withLongLock } from '../files/lock.ts';
import { withFilmPage } from './page.ts';
import { versionDir } from './versions.ts';
import { startVideo, type VideoWriter } from './video-writer.ts';

type Options = { theme?: string; fps?: number; onFrame?(done: number, of: number): void };

export function exportVideo(course: Course, id: string, options: Options = {}): Promise<string> {
    const dir = join(course.buildDir, id);
    const busy = `${id} is being exported by another command, which may go on after the one who ran it is gone: wait until that has ended`;
    return withFilmPage(course, id, options, (page, film) =>
        withLongLock(dir, busy, () => writeVideo(page, film, { file: join(dir, `${id}.mp4`), course, ...options })),
    );
}

async function writeVideo(
    page: Page,
    film: Film,
    { file, course, fps = film.fps, onFrame }: Options & { file: string; course: Course },
): Promise<string> {
    const unfinished = `${file}.part`;
    // Of the version that is on the page: a newer one may have been published since.
    const sound = film.version && join(versionDir(course, film.id, film.version), 'narration.wav');
    const video = startVideo({
        file: unfinished,
        fps,
        sound: film.narrated && sound && existsSync(sound) ? sound : undefined,
    });
    try {
        await filmFrames(page, video, { fps, count: Math.ceil(film.total * fps), onFrame });
        await video.finish();
        renameSync(unfinished, file);
        return file;
    } finally {
        // A frame that threw leaves ffmpeg waiting for the next: it is stopped, and is gone before its file is.
        await video.stop();
        rmSync(unfinished, { force: true });
    }
}

async function filmFrames(
    page: Page,
    video: VideoWriter,
    { fps, count, onFrame }: { fps: number; count: number; onFrame?: Options['onFrame'] },
): Promise<void> {
    for (let frame = 0; frame < count && !video.hasEnded(); frame++) {
        await page.evaluate((time) => window.__setTime(time), frame / fps);
        await video.add(await page.screenshot({ type: 'jpeg', quality: 92 }));
        onFrame?.(frame + 1, count);
    }
}
