// The lock of a course: who holds it works alone, also after somebody was taken for dead.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ROOT, scratch } from './helpers.ts';

const until = async (there: () => boolean) => {
    while (!there()) await new Promise((done) => setTimeout(done, 10));
};

test('one who comes back late from a lock that was taken over does not open it for a third', async () => {
    const dir = scratch('course');
    const log = join(dir, 'log');
    appendFileSync(log, '');
    const lines = () => readFileSync(log, 'utf8').split('\n').filter(Boolean);
    /** A program that holds the lock for so many milliseconds. */
    const holder = (name: string, long: number) => {
        const work = `import { appendFileSync } from 'node:fs';
            import { withCourseLock } from '${join(ROOT, 'engine/server/files/lock.ts')}';
            const say = (what) => appendFileSync('${log}', '${name} ' + what + '\\n');
            withCourseLock('${dir}', () => {
                say('in');
                Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ${long});
                say('out');
            });`;
        return new Promise((done) =>
            spawn('node', ['--input-type=module', '-e', work], { stdio: 'inherit' }).on('close', done),
        );
    };
    const slow = holder('slow', 2500);
    await until(() => lines().includes('slow in'));
    // It looks as if it had given no sign for long.
    const lock = join(dir, '.lock');
    const then = new Date(Date.now() - 60_000);
    for (const path of [...readdirSync(lock).map((name) => join(lock, name)), lock]) utimesSync(path, then, then);
    const second = holder('second', 4000);
    await until(() => lines().includes('second in'));
    const third = holder('third', 0);
    expect(await Promise.all([slow, second, third])).toEqual([0, 0, 0]);
    expect(lines()).toEqual(['slow in', 'second in', 'slow out', 'second out', 'third in', 'third out']);
    expect(existsSync(lock)).toBe(false);
}, 30_000);
