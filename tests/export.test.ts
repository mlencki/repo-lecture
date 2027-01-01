import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { exportVideo } from '../engine/server/lesson/export.ts';
import { narrationHash } from '../engine/server/lesson/narration.ts';
import { takeStills } from '../engine/server/lesson/stills.ts';
import { copyDemo, course, publish, silence } from './helpers.ts';

const ID = '01-01-an-order';

test('a lesson is exported as a video as long as its film, in the size of the stage', async () => {
    const c = course(copyDemo().env);
    const film = await publish(c, ID);
    const frames: number[] = [];
    // Few frames a second, so that the test is short; the picture and the length are the same.
    const file = await exportVideo(c, ID, { fps: 2, onFrame: (done, of) => frames.push(done / of) });
    expect(file).toBe(join(c.buildDir, ID, `${ID}.mp4`));
    const probe = spawnSync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'stream=codec_name,width,height:format=duration', '-of', 'json', file],
        {
            encoding: 'utf8',
        },
    );
    const { streams, format } = JSON.parse(probe.stdout);
    expect(streams).toMatchObject([{ codec_name: 'h264', width: 1920, height: 1080 }]);
    expect(streams).toHaveLength(1);
    expect(Math.abs(Number(format.duration) - film.total)).toBeLessThan(1);
    expect(frames.at(-1)).toBe(1);
}, 120_000);

test('a lesson with no film is not exported', async () => {
    const c = course(copyDemo().env);
    await expect(exportVideo(c, ID)).rejects.toThrow(`${ID} is not published yet: build it first`);
    expect(existsSync(join(c.buildDir, ID, `${ID}.mp4`))).toBe(false);
});

/** The demo lesson with a narration beside it, a second to a segment, and the film made with it. */
async function narrated(sound: (seconds: number) => Buffer) {
    const c = course(copyDemo().env);
    const { segments } = JSON.parse(readFileSync(c.lessonFile(ID), 'utf8'));
    const times = segments.map((segment: any, index: number) => ({
        start: index,
        voice: index + 0.3,
        spoken: 0.5,
        end: index + 1,
        hash: narrationHash(segment),
    }));
    mkdirSync(join(c.draftsDir, ID), { recursive: true });
    writeFileSync(
        join(c.draftsDir, ID, 'timeline.json'),
        JSON.stringify({ voice: 'am_michael', total: segments.length, segments: times }),
    );
    writeFileSync(join(c.draftsDir, ID, 'narration.wav'), sound(segments.length));
    expect((await publish(c, ID)).narrated).toBe(true);
    return c;
}

test('a spoken lesson is exported with its voice', async () => {
    const c = await narrated(silence);
    const file = await exportVideo(c, ID, { fps: 2 });
    const probe = spawnSync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'stream=codec_name:format=duration', '-of', 'json', file],
        { encoding: 'utf8' },
    );
    const { streams, format } = JSON.parse(probe.stdout);
    expect(streams).toMatchObject([{ codec_name: 'h264' }, { codec_name: 'aac' }]);
    expect(streams).toHaveLength(2);
    expect(Math.abs(Number(format.duration) - 6)).toBeLessThan(1);
}, 60_000);

test('a narration that is no sound ends the export with one line, and no video is left', async () => {
    const c = await narrated(() => Buffer.from('not a sound'));
    await expect(exportVideo(c, ID, { fps: 2 })).rejects.toThrow(/^the video could not be written: [^\n]+$/);
    expect(existsSync(join(c.buildDir, ID)) ? readdirSync(join(c.buildDir, ID)) : []).toEqual([]);
}, 30_000);

test('when ffmpeg cannot be started the export ends with one line, and no video is left', async () => {
    const c = course(copyDemo().env);
    await publish(c, ID);
    const { PATH } = process.env;
    process.env.PATH = '/nowhere';
    try {
        await expect(exportVideo(c, ID, { fps: 2 })).rejects.toThrow(
            'the video could not be written: spawn ffmpeg ENOENT',
        );
    } finally {
        process.env.PATH = PATH;
    }
    expect(existsSync(join(c.buildDir, ID)) ? readdirSync(join(c.buildDir, ID)) : []).toEqual([]);
}, 30_000);

test('one command at a time exports a lesson, and one takes its stills', async () => {
    const c = course(copyDemo().env);
    await publish(c, ID);
    const other = exportVideo(c, ID, {
        fps: 2,
        onFrame: (done) => {
            if (done === 1) second ??= exportVideo(c, ID, { fps: 2 }).catch(({ message }) => message);
        },
    });
    let second: Promise<string> | undefined;
    expect(existsSync(await other)).toBe(true);
    expect(await second).toContain('is being exported by another command');
    const stills = await Promise.allSettled([takeStills(c, ID), takeStills(c, ID)]);
    expect(stills.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
}, 90_000);

test('what is not the id of a lesson is refused before anything is made or removed, for a video and for stills', async () => {
    const { dir, env } = copyDemo();
    const c = course(env);
    // A folder beside the films, as an id with dots in it would name it.
    mkdirSync(join(dir, 'kept/stills'), { recursive: true });
    writeFileSync(join(dir, 'kept/film.json'), '{}');
    for (const id of ['../kept', '01-01-an-order/../../kept', 'x']) {
        await expect(takeStills(c, id), id).rejects.toThrow(`${id} is not the id of a lesson`);
        await expect(exportVideo(c, id), id).rejects.toThrow(`${id} is not the id of a lesson`);
    }
    expect(existsSync(join(dir, 'kept/stills'))).toBe(true);
    expect(existsSync(join(dir, 'build'))).toBe(false);
});

test('a theme that is not there is refused by name, for a video and for stills', async () => {
    const c = course(copyDemo().env);
    await publish(c, ID);
    const none = 'there is no theme neon: there are stage, paper, midnight, daylight, forest, contrast';
    await expect(exportVideo(c, ID, { theme: 'neon' })).rejects.toThrow(none);
    await expect(takeStills(c, ID, 'neon')).rejects.toThrow(none);
    expect(existsSync(join(c.buildDir, ID)) ? readdirSync(join(c.buildDir, ID)) : []).toEqual([]);
});
