// `start` runs on the computer of the viewer, in the folder of the repository to learn. Here Docker is a script that
// writes down what it was asked, and the tool is a clone of a repository of its own.
import { spawn, spawnSync } from 'node:child_process';
import {
    chmodSync,
    copyFileSync,
    existsSync,
    lstatSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    readlinkSync,
    renameSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { ROOT, scratch } from './helpers.ts';

const NAME = 'ghcr\\.io/mlencki/repo-lecture:[0-9a-f]{16}';
const settingOf = (tool: string, name: string) =>
    readFileSync(join(tool, '.env'), 'utf8').match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1];
const imageOf = (tool: string) => settingOf(tool, 'IMAGE');
const projectOf = (tool: string) => settingOf(tool, 'COMPOSE_PROJECT_NAME');

function computer() {
    const root = scratch('computer');
    const [home, bin, origin] = ['home', 'bin', 'origin'].map((name) => join(root, name));
    for (const dir of [home, bin, origin]) mkdirSync(dir);
    writeFileSync(
        join(bin, 'docker'),
        `#!/bin/sh
case "$*" in
    *' top '*) cat '${root}/running' 2> /dev/null; exit 0 ;;
    *' logs '*) cat "$PWD/broken.txt" 2> /dev/null ;;
    'image inspect '*) grep -qx "$3" '${root}/images' 2> /dev/null; exit ;;
    'images '*) cat '${root}/images'; exit ;;
    'pull '*) [ ! -e '${root}/published' ] || pulled=$2 ;;
    *' build') [ ! -e '${root}/build-fails' ] || exit 1; built=\${IMAGE:-$(sed -n 's/^IMAGE=//p' .env)} ;;
    *' up '*) [ ! -e broken.txt ] || exit 1 ;;
esac
echo "$PWD: $*\${COMPOSE_FILE:+ with $COMPOSE_FILE}\${PORT:+ at $PORT}" >> '${root}/docker.log'
[ -z "\${pulled:-}\${built:-}" ] || echo "\${pulled:-}\${built:-}" >> '${root}/images'
case "$*" in 'pull '*) [ -n "\${pulled:-}" ]; exit ;; esac
case "$*" in *' queue wait '*) code=$(head -n 1 '${root}/waits'); sed -i 1d '${root}/waits'; exit "$code" ;; esac
`,
    );
    chmodSync(join(bin, 'docker'), 0o755);
    const git = (dir: string, ...args: string[]) => {
        const run = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
            cwd: dir,
            encoding: 'utf8',
        });
        expect(run.status, run.stderr).toBe(0);
    };
    for (const file of ['start', 'lecture']) copyFileSync(join(ROOT, file), join(origin, file));
    writeFileSync(join(origin, '.gitignore'), '.env\ncourses/\ncompose.override.yaml\n');
    git(origin, 'init', '-q', '-b', 'main');
    git(origin, 'add', '.');
    git(origin, 'commit', '-qm', 'one');
    const tool = join(home, '.repo-lecture');
    git(root, 'clone', '-q', origin, tool);
    const project = (path: string) => {
        const dir = join(home, path);
        mkdirSync(join(dir, '.git'), { recursive: true });
        return dir;
    };
    const env: Record<string, string> = { HOME: home, PATH: `${bin}:${process.env.PATH}`, LECTURE_PATIENCE: '0' };
    const run = (cwd: string, script = join(tool, 'start'), ...args: string[]) =>
        spawnSync(script, args, { cwd, encoding: 'utf8', env });
    /** The origin has something new. */
    const released = (name: string, text = 'new') => {
        writeFileSync(join(origin, name), text);
        git(origin, 'add', '.');
        git(origin, 'commit', '-qm', name);
    };
    return {
        root,
        home,
        env,
        released,
        origin,
        tool,
        git,
        project,
        run,
        mounts: () => parse(readFileSync(join(tool, 'compose.override.yaml'), 'utf8')).services.app.volumes as string[],
        asked: () => (existsSync(join(root, 'docker.log')) ? readFileSync(join(root, 'docker.log'), 'utf8') : ''),
    };
}

test('the first start in a project makes its course, mounts it read only and asks for what it needs first', () => {
    const { tool, project, run, mounts, asked } = computer();
    const shop = project('code/My Shop_2');
    mkdirSync(join(shop, 'src/orders'), { recursive: true });
    // From a folder inside it, too: the repository is the nearest folder above with a .git.
    const { status, stdout, stderr } = run(join(shop, 'src/orders'));
    expect(status, stderr).toBe(0);
    expect(stdout).toBe(
        `course: my-shop-2\nrepository: ${shop}\npage: http://localhost:8600/?course=my-shop-2\nnext: read ${tool}/skills/work-queue/rules.md, then ${tool}/skills/work-queue/SKILL.md\n`,
    );
    for (const [, next] of stdout.matchAll(/\/(skills\/\S+\.md)/g))
        expect(existsSync(join(ROOT, next)), next).toBe(true);
    expect(mounts()).toEqual([`${shop}:/repos/my-shop-2:ro`]);
    expect(JSON.parse(readFileSync(join(tool, 'courses/my-shop-2/course.json'), 'utf8'))).toEqual({
        name: 'my-shop-2',
    });
    expect(readFileSync(join(tool, '.env'), 'utf8')).toMatch(
        new RegExp(
            `^COMPOSE_PROJECT_NAME=repo-lecture-[0-9]+\nPORT=8600\nUID=${process.getuid?.()}\nGID=${process.getgid?.()}\nCODE=[0-9a-f]{40}\nIMAGE=${NAME}\n$`,
        ),
    );
    expect(asked()).toBe(
        `${tool}: pull ${imageOf(tool)}\n${tool}: compose build\n${tool}: compose up -d --wait\n${tool}: image rm ${projectOf(tool)}-app\n${tool}: compose exec -T app lecture queue begin --course my-shop-2\n`,
    );
});

test('the next start in the same project finds its course; what a deleted course left is no part of the new one', () => {
    const { tool, project, run, mounts } = computer();
    const shop = project('shop');
    run(shop);
    writeFileSync(join(tool, 'courses/shop/map.json'), '{}');
    expect(run(shop).stdout).toMatch(/^course: shop\n/);
    expect(existsSync(join(tool, 'courses/shop/map.json'))).toBe(true);
    // A course deleted on the page leaves its mount, and an agent that still worked on it may leave a file.
    rmSync(join(tool, 'courses/shop'), { recursive: true });
    mkdirSync(join(tool, 'courses/shop/queue'), { recursive: true });
    expect(run(shop).stdout).toMatch(/^course: shop\n/);
    expect(readdirSync(join(tool, 'courses/shop'))).toEqual(['course.json']);
    expect(mounts()).toHaveLength(1);
});

test('another project of the same name gets a course of its own, and what the settings hold stays', () => {
    const { tool, project, run, mounts } = computer();
    const written =
        'services:\n  app:\n    volumes:\n      - ./examples/demo/target:/repos/demo:ro # the demo\n    environment:\n      A: b\n';
    writeFileSync(join(tool, 'compose.override.yaml'), written);
    for (const dir of ['courses/demo', 'examples/demo/target']) mkdirSync(join(tool, dir), { recursive: true });
    writeFileSync(join(tool, 'courses/demo/course.json'), '{}');
    const [one, two, longer] = [project('a/shop'), project('b/shop'), project('b/shop-old')];
    for (const dir of [one, two, longer]) expect(run(dir).status).toBe(0);
    expect(mounts()).toEqual([
        './examples/demo/target:/repos/demo:ro',
        `${one}:/repos/shop:ro`,
        `${two}:/repos/shop-2:ro`,
        `${longer}:/repos/shop-old:ro`,
    ]);
    expect(parse(readFileSync(join(tool, 'compose.override.yaml'), 'utf8')).services.app.environment).toEqual({
        A: 'b',
    });
    expect(run(two).stdout).toMatch(/^course: shop-2\n/);
});

test('a newer version of the tool is noted and not taken; asked for, it is brought and the container made again', () => {
    const { origin, tool, released, project, run } = computer();
    const shop = project('shop');
    const code = () => readFileSync(join(tool, '.env'), 'utf8').match(/^CODE=(.+)$/m)?.[1];
    const noted = () => existsSync(join(tool, 'courses/.update'));
    run(shop);
    expect(noted()).toBe(false);
    const before = code();
    released('new.txt');
    expect(run(shop).status).toBe(0);
    expect([noted(), existsSync(join(tool, 'new.txt')), code()]).toEqual([true, false, before]);
    // Without a network it goes on, and what was known stays known.
    renameSync(origin, `${origin}-gone`);
    expect(run(shop).status).toBe(0);
    expect(noted()).toBe(true);
    const failed = run(shop, undefined, '--update');
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain('could not be updated');
    renameSync(`${origin}-gone`, origin);
    expect(run(shop, undefined, '--update').stdout).toMatch(/^course: shop\n/);
    expect([noted(), existsSync(join(tool, 'new.txt'))]).toEqual([false, true]);
    // The version is a setting of the container: Compose makes it again when this has changed.
    expect(code()).not.toBe(before);
    expect(parse(readFileSync(join(ROOT, 'compose.yaml'), 'utf8')).services.app.environment.LECTURE_CODE).toMatch(
        /^\$\{CODE\b/,
    );
});

test('the container is not made again while a lesson is spoken for another course; an agent that only waits is no reason', () => {
    const { root, tool, project, run, asked } = computer();
    const [shop, blog] = [project('shop'), project('blog')];
    run(shop);
    const running = (command: string) =>
        writeFileSync(
            join(root, 'running'),
            `UID PID CMD\n1 1 node /app/engine/cli.ts serve\n1 2 node /app/engine/cli.ts ${command}\n`,
        );
    running('build 01-01-an-order --course shop');
    // The same project needs no new container.
    expect(run(shop).status).toBe(0);
    const before = asked();
    const { status, stderr } = run(blog);
    expect(status).toBe(1);
    expect(stderr).toContain('busy with another course');
    expect(asked()).toBe(before);
    // Neither when it is run again: what it wrote before it gave up does not make it forget.
    expect(run(blog).status).toBe(1);
    // Nor for the course that is there: Compose would make the container again for what is new in the settings.
    expect(run(shop).status).toBe(1);
    for (const spoken of ['--course shop build 01-01-an-order', '--course=queue build 01-01-an-order']) {
        running(spoken);
        expect(run(blog).status, spoken).toBe(1);
    }
    for (const waiting of [
        'queue wait --course shop',
        '--course shop queue wait --forever',
        '--course=shop queue wait',
    ]) {
        writeFileSync(join(tool, 'courses/.anew'), '');
        running(waiting);
        expect(run(blog).status, waiting).toBe(0);
        expect(existsSync(join(tool, 'courses/.anew')), waiting).toBe(false);
    }
});

test('a wait without an end is repeated on the host while there is nothing, and ends as the last one did', () => {
    const { root, tool, project, run, asked } = computer();
    const shop = project('shop');
    expect(run(shop).status).toBe(0);
    const before = asked();
    const waits = (codes: string, words = '--course shop queue wait --forever') => {
        writeFileSync(join(root, 'waits'), codes);
        return run(shop, join(tool, 'lecture'), ...words.split(' '));
    };
    expect(waits('75\n75\n0\n').status).toBe(0);
    expect(asked().slice(before.length)).toBe(
        `${tool}: compose exec -T -e LECTURE_FOLDER=${tool} app lecture --course shop queue wait --forever\n`.repeat(3),
    );
    // The container was made again, or the course was deleted: whoever waits is told.
    expect(waits('75\n137\n').status).toBe(137);
    expect(waits('75\n0\n', 'queue wait --course shop --forever').status).toBe(0);
});

test('what the shell of the caller has set for a project of its own is not used for the tool', () => {
    const { env, tool, project, run, asked } = computer();
    Object.assign(env, { COMPOSE_FILE: '/theirs.yaml', PORT: '3000' });
    const shop = project('shop');
    expect(run(shop).stdout).toContain('http://localhost:8600/');
    run(shop, join(tool, 'lecture'), 'queue');
    expect(asked()).toContain('lecture queue');
    expect(asked()).not.toMatch(/theirs|3000/);
});

test('a clone elsewhere hands over to the one at ~/.repo-lecture, and says how to link itself when there is none', () => {
    const { home, tool, project, run, mounts } = computer();
    const shop = project('shop');
    const elsewhere = join(home, 'elsewhere');
    mkdirSync(elsewhere);
    copyFileSync(join(ROOT, 'start'), join(elsewhere, 'start'));
    expect(run(shop, join(elsewhere, 'start')).status).toBe(0);
    expect(mounts()).toEqual([`${shop}:/repos/shop:ro`]);
    expect(existsSync(join(elsewhere, 'courses'))).toBe(false);

    renameSync(tool, join(home, 'mine'));
    const { status, stderr } = run(shop, join(home, 'mine/start'));
    expect(status).toBe(1);
    expect(stderr).toContain(`ln -s '${home}/mine' ~/.repo-lecture`);
    symlinkSync(join(home, 'mine'), tool);
    expect(run(shop).stdout).toMatch(/^course: shop\n/);
});

test('a folder that is no project is refused before anything is written', () => {
    const { home, env, tool, project, run, asked } = computer();
    expect(run(home).stderr).toContain('is not a repository');
    expect(run(tool).stderr).toContain('this is the folder of repo-lecture');
    expect(run(project('a:b')).stderr).toContain('has a character');
    // Neither is a home reached through a link, nor a worktree, whose git folder is elsewhere.
    symlinkSync(home, `${home}-link`);
    env.HOME = `${home}-link`;
    expect(run(home).stderr).toContain('is not a repository');
    const worktree = join(home, 'worktree');
    mkdirSync(worktree);
    writeFileSync(join(worktree, '.git'), 'gitdir: /elsewhere');
    expect(run(worktree).stderr).toContain('is a worktree or a submodule');
    // Nor one whose git folder is a link: in the container it leads nowhere, or into the repository of another course.
    const linked = join(home, 'linked');
    mkdirSync(linked);
    for (const elsewhere of [join(project('shop'), '.git'), '/repos/shop/.git']) {
        rmSync(join(linked, '.git'), { force: true });
        symlinkSync(elsewhere, join(linked, '.git'));
        expect(run(linked).stderr, elsewhere).toContain('is a link');
    }
    expect(existsSync(join(tool, 'courses'))).toBe(false);
    expect(asked()).toBe('');
});

test('a command goes to the container from any folder', () => {
    const { tool, project, run, asked } = computer();
    run(project('shop'), join(tool, 'lecture'), 'queue', 'say', 'x', 'two words', '--course', 'shop');
    expect(asked()).toBe(
        `${tool}: compose exec -T -e LECTURE_FOLDER=${tool} app lecture queue say x two words --course shop\n`,
    );
});

test('a course is named in as many letters as its file takes', () => {
    const { project, run } = computer();
    expect(run(project(`${'a'.repeat(49)}-long-name`)).stdout).toMatch(new RegExp(`^course: ${'a'.repeat(49)}\n`));
});

test('a project elsewhere is given by its path; the port of the settings is the port of the page', () => {
    const { home, tool, project, run, mounts } = computer();
    const shop = project('code/shop');
    writeFileSync(join(tool, '.env'), 'PORT=8700\n');
    const { status, stdout, stderr } = run(home, join(tool, 'start'), shop);
    expect(status, stderr).toBe(0);
    expect(stdout).toContain('page: http://localhost:8700/?course=shop\n');
    expect(mounts()).toEqual([`${shop}:/repos/shop:ro`]);
    expect(run(home, join(tool, 'start'), join(home, 'nowhere')).status).not.toBe(0);
});

test('without Docker, or when it fails, the start ends with a word of it and does not say that the page is there', () => {
    const { root, tool, project, run } = computer();
    const shop = project('shop');
    writeFileSync(join(root, 'bin/docker'), '#!/bin/sh\necho "no space left" >&2\nexit 1\n', { mode: 0o755 });
    const failed = run(shop);
    expect(failed.status).not.toBe(0);
    expect(failed.stderr).toContain('no space left');
    expect(failed.stdout).not.toContain('page:');
    expect(existsSync(join(tool, 'courses'))).toBe(true);
});

test('starts at the same time wait for each other: every repository keeps its mount and its course', async () => {
    const { env, tool, project, mounts } = computer();
    Object.assign(env, { LECTURE_PATIENCE: '60' });
    const names = ['shop', 'blog', 'forum'];
    const ended = await Promise.all(
        names.map(
            (name) =>
                new Promise((done) =>
                    spawn(join(tool, 'start'), { cwd: project(name), env, stdio: 'ignore' }).on('close', done),
                ),
        ),
    );
    expect(ended).toEqual([0, 0, 0]);
    expect(
        mounts()
            .map((mount) => mount.split(':')[1])
            .sort(),
    ).toEqual(['/repos/blog', '/repos/forum', '/repos/shop']);
    expect(readdirSync(join(tool, 'courses')).sort()).toEqual(['blog', 'forum', 'shop']);
}, 60_000);

test('a start that was killed does not stop the next one; one that still runs does', () => {
    const { tool, project, run } = computer();
    const shop = project('shop');
    const lock = join(tool, 'courses/.starting');
    mkdirSync(join(tool, 'courses'));
    symlinkSync(String(process.pid), lock);
    const { status, stderr } = run(shop);
    expect([status, stderr]).toEqual([
        1,
        expect.stringContaining(`still being started by another command (if none runs, delete ${lock})`),
    ]);
    expect(lstatSync(lock).isSymbolicLink()).toBe(true);
    rmSync(lock);
    symlinkSync(String(spawnSync('true').pid), lock);
    expect(run(shop).status).toBe(0);
    expect(lstatSync(lock, { throwIfNoEntry: false })).toBeUndefined();
});

test('a lock left by a killed start, and taken over by another start in the meantime, is not taken from that one', () => {
    const { root, tool, project, run } = computer();
    const shop = project('shop');
    const lock = join(tool, 'courses/.starting');
    mkdirSync(join(tool, 'courses'));
    const killed = String(spawnSync('true').pid);
    symlinkSync(killed, lock);
    // The other start is as fast as can be: it has the lock right after this one has read who left it.
    const readlink = join(root, 'bin/readlink');
    writeFileSync(
        readlink,
        `#!/bin/sh
/usr/bin/env -i PATH=/usr/bin:/bin readlink "$@"
[ -e '${root}/taken' ] || { touch '${root}/taken'; ln -sfn ${process.pid} '${lock}'; }
`,
    );
    chmodSync(readlink, 0o755);
    expect(run(shop)).toMatchObject({ status: 1, stderr: expect.stringContaining('still being started') });
    expect(readlinkSync(lock)).toBe(String(process.pid));
});

test('a course whose name is the number of the running start does not open its lock', () => {
    const { tool, project, run } = computer();
    mkdirSync(join(tool, 'courses', String(process.pid)), { recursive: true });
    symlinkSync(String(process.pid), join(tool, 'courses/.starting'));
    expect(run(project('shop'))).toMatchObject({ status: 1, stderr: expect.stringContaining('still being started') });
});

test('a deleted course is no longer mounted; a repository that is not there is set aside and mounted again when it is back', () => {
    const { home, tool, project, run, mounts } = computer();
    const [shop, blog, forum] = [project('shop'), project('blog'), project('forum')];
    for (const dir of [shop, blog, forum]) run(dir);
    rmSync(join(tool, 'courses/shop'), { recursive: true });
    renameSync(blog, join(home, 'moved'));
    const { status, stderr } = run(forum);
    expect(status, stderr).toBe(0);
    expect(stderr).toContain(`${shop} is no longer mounted`);
    expect(stderr).toContain(`${blog} is not there`);
    expect(mounts()).toEqual([`${forum}:/repos/forum:ro`]);
    // Its own name is still taken, and it is found again by it.
    renameSync(join(home, 'moved'), blog);
    expect(run(blog).stdout).toMatch(/^course: blog\n/);
    expect(mounts()).toEqual([`${blog}:/repos/blog:ro`, `${forum}:/repos/forum:ro`]);
});

test('an update that cannot be built, or does not start, leaves the version there was', () => {
    const { root, tool, released, project, run, asked } = computer();
    const shop = project('shop');
    run(shop);
    const settings = readFileSync(join(tool, '.env'), 'utf8');
    released('package.json', '{}');
    released('broken.txt');
    writeFileSync(join(root, 'build-fails'), '');
    const before = asked();
    const unbuilt = run(shop, undefined, '--update');
    expect([unbuilt.status, unbuilt.stderr]).toEqual([1, expect.stringContaining('cannot be built')]);
    expect(existsSync(join(tool, 'broken.txt'))).toBe(false);
    // The container was not touched.
    expect(asked().slice(before.length)).not.toContain(' up ');
    rmSync(join(root, 'build-fails'));
    const { status, stdout, stderr } = run(shop, undefined, '--update');
    expect([status, stdout, stderr]).toEqual([1, '', expect.stringContaining('The one before is back')]);
    expect(existsSync(join(tool, 'broken.txt'))).toBe(false);
    expect(readFileSync(join(tool, '.env'), 'utf8')).toBe(settings);
    // The page offers it again.
    expect(existsSync(join(tool, 'courses/.update'))).toBe(true);
});

test('a published image is downloaded once, stays while its files are the same, and an older one is removed', () => {
    const { root, tool, released, project, run, asked } = computer();
    const shop = project('shop');
    writeFileSync(join(root, 'published'), '');
    expect(run(shop).status).toBe(0);
    const first = imageOf(tool);
    expect(asked()).toContain(`pull ${first}\n`);
    released('code.ts');
    expect(run(shop, undefined, '--update').status).toBe(0);
    expect(run(shop).status).toBe(0);
    expect(imageOf(tool)).toBe(first);
    expect(asked().match(/: pull /g)).toHaveLength(1);
    released('package.json', '{}');
    expect(run(shop, undefined, '--update').status).toBe(0);
    const second = imageOf(tool);
    expect(second).not.toBe(first);
    expect(asked().match(/: pull /g)).toHaveLength(2);
    expect(asked()).toContain(`image rm ${first}\n`);
    expect(asked()).not.toContain(`image rm ${second}\n`);
    expect(asked()).not.toContain(' build\n');
    expect(run(tool, undefined, '--image').stdout).toBe(`${second}\n`);
});

test('an image whose files were changed by hand is built here, at every start, under a name of its own', () => {
    const { root, tool, released, project, run, asked } = computer();
    released('package.json', '{}');
    writeFileSync(join(root, 'published'), '');
    const shop = project('shop');
    expect(run(shop, undefined, '--update').status).toBe(0);
    writeFileSync(join(tool, 'package.json'), '{ "mine": 1 }');
    const before = asked();
    for (const _ of [1, 2]) expect(run(shop).status).toBe(0);
    expect(imageOf(tool)).toBe('');
    expect(
        asked()
            .slice(before.length)
            .match(/compose build\n/g),
    ).toHaveLength(2);
    expect(asked().slice(before.length)).not.toMatch(/pull|image rm/);
});

test('every file the image is built from is part of its name', () => {
    const copied = [...readFileSync(join(ROOT, 'Dockerfile'), 'utf8').matchAll(/^COPY (?!--from)(.+) \S+$/gm)];
    const named =
        readFileSync(join(ROOT, 'start'), 'utf8')
            .match(/^image_inputs='(.+)'$/m)?.[1]
            .split(' ') ?? [];
    expect(named.toSorted()).toEqual(
        ['Dockerfile', '.dockerignore', ...copied.flatMap(([, files]) => files.split(' '))].toSorted(),
    );
});

test('the code is not changed under a lesson that is being spoken', () => {
    const { root, tool, released, project, run } = computer();
    const shop = project('shop');
    run(shop);
    released('new.txt');
    writeFileSync(join(root, 'running'), '1 2 node /app/engine/cli.ts build 01-01-an-order --course shop\n');
    expect(run(shop, undefined, '--update').stderr).toContain('busy with a course');
    expect(existsSync(join(tool, 'new.txt'))).toBe(false);
});

/** Runs lines of a shell in the clone of the tool at the moment an update has changed its code. */
const onceMerged = (tool: string, lines: string) =>
    writeFileSync(join(tool, '.git/hooks/post-merge'), `#!/bin/sh\n${lines}\n`, { mode: 0o755 });

test('an update interrupted after the code was changed still knows the way back, at the next start and at the next update', () => {
    for (const next of [[], ['--update']]) {
        const { tool, released, project, run } = computer();
        const shop = project('shop');
        run(shop);
        const commit = () => readFileSync(join(tool, '.git/refs/heads/main'), 'utf8');
        const before = commit();
        released('broken.txt');
        onceMerged(tool, 'kill -9 "$(readlink courses/.starting)"');
        expect(run(shop, undefined, '--update').signal).toBe('SIGKILL');
        expect(commit()).not.toBe(before);
        rmSync(join(tool, '.git/hooks/post-merge'));
        if (next.length) released('more.txt');
        const { status, stderr } = run(shop, undefined, ...next);
        expect([status, stderr]).toEqual([1, expect.stringContaining('The one before is back')]);
        expect(commit()).toBe(before);
        expect(run(shop).status).toBe(0);
    }
});

test('an update that gives up waiting for a lesson keeps the newer code, says so, and the next start ends it', () => {
    const { root, tool, released, project, run } = computer();
    const shop = project('shop');
    run(shop);
    released('new.txt');
    const running = join(root, 'running');
    onceMerged(tool, `echo '1 2 node /app/engine/cli.ts build 01-01-an-order --course shop' > '${running}'`);
    const { status, stderr } = run(shop, undefined, '--update');
    expect([status, stderr]).toEqual([1, expect.stringContaining('still busy with another course')]);
    expect(stderr).not.toContain('does not start');
    expect(existsSync(join(tool, 'new.txt'))).toBe(true);
    rmSync(running);
    expect(run(shop).status).toBe(0);
    expect(readdirSync(join(tool, 'courses'))).toEqual(['shop']);
});

test('a clone that cannot be updated is told so before anything is built, and its commits are never undone', () => {
    const { tool, git, released, project, run, asked } = computer();
    const shop = project('shop');
    run(shop);
    released('new.txt');
    const before = asked();
    writeFileSync(join(tool, 'broken.txt'), 'mine');
    git(tool, 'add', 'broken.txt');
    git(tool, 'commit', '-qm', 'mine');
    expect(run(shop, undefined, '--update').stderr).toBe(
        'repo-lecture could not be updated: its clone has commits of its own.\n',
    );
    writeFileSync(join(tool, 'courses/.before'), readFileSync(join(tool, '.git/refs/remotes/origin/main'), 'utf8'));
    expect(run(shop).stderr).toContain('set another PORT in');
    expect(existsSync(join(tool, 'broken.txt'))).toBe(true);
    git(tool, 'checkout', '-q', '--detach');
    expect(run(shop, undefined, '--update').stderr).toBe(
        'repo-lecture could not be updated: its clone is not on a branch that follows the original.\n',
    );
    expect(asked().slice(before.length)).not.toContain(' build\n');
});

test('an interrupted build leaves no copy behind', () => {
    const { root, env, tool, released, project, run } = computer();
    const shop = project('shop');
    run(shop);
    released('new.txt');
    const copies = join(root, 'tmp');
    mkdirSync(copies);
    env.TMPDIR = copies;
    writeFileSync(
        join(root, 'bin/docker'),
        `#!/bin/sh\ncase "$*" in *' build') ;; *) exit 1 ;; esac\nls '${copies}' >> '${root}/copied'\nkill -TERM $PPID\n`,
        {
            mode: 0o755,
        },
    );
    expect(run(shop, undefined, '--update').status).toBe(1);
    expect(readFileSync(join(root, 'copied'), 'utf8')).not.toBe('');
    expect(readdirSync(copies)).toEqual([]);
    expect(existsSync(join(tool, 'new.txt'))).toBe(false);
});

test('a second installation has containers of its own; settings that are there are kept', () => {
    const [first, second] = [computer(), computer()];
    const [one, two] = [first, second].map(({ tool, project, run }) => {
        run(project('shop'));
        return readFileSync(join(tool, '.env'), 'utf8').match(/^COMPOSE_PROJECT_NAME=(.+)$/m)?.[1];
    });
    expect(one).not.toBe(two);
    // An image built here has the name of its installation.
    expect(parse(readFileSync(join(ROOT, 'compose.yaml'), 'utf8')).services.app.image).toBe(
        ['$', '{IMAGE:-$', '{COMPOSE_PROJECT_NAME}-app}'].join(''),
    );
    // An installation from before had no name in its settings.
    writeFileSync(join(first.tool, '.env'), 'PORT=8600\nUID=1\nGID=1\n');
    first.run(first.project('shop'));
    expect(readFileSync(join(first.tool, '.env'), 'utf8')).toMatch(/^PORT=8600\nUID=1\nGID=1\nCODE=.+\nIMAGE=.+\n$/);
});

test('doctor asks Docker first for what only it knows, so that this is there when the container is not', () => {
    const { tool, project, run, asked } = computer();
    run(project('shop'), join(tool, 'lecture'), 'doctor');
    expect(asked().replaceAll(`${tool}: `, '').trimEnd().split('\n')).toEqual([
        'version --format Docker {{.Server.Version}}',
        'compose ps --all',
        'compose logs --no-log-prefix --tail 20 app',
        `compose exec -T -e LECTURE_FOLDER=${tool} app lecture doctor`,
    ]);
});

test('a page that cannot be built is told with the last lines of the log, and not as a port that is taken', () => {
    const { tool, released, project, run } = computer();
    const shop = project('shop');
    run(shop);
    const log = 'main.tsx:7 Unexpected token\nThe page could not be built. What the compiler says stands above.\n';
    released('broken.txt', log);
    const updated = run(shop, undefined, '--update');
    expect(updated.status).toBe(1);
    expect(updated.stderr).toContain(log);
    expect(updated.stderr).toContain(
        'the newer version does not start: its page cannot be built, see the log above. The one before is back.',
    );
    // Broken by hand, there is no version to go back to.
    writeFileSync(join(tool, 'broken.txt'), log);
    const { status, stderr } = run(shop);
    expect(status).toBe(1);
    expect(stderr).toContain(log);
    expect(stderr).toContain('repo-lecture did not start: its page cannot be built');
    expect(stderr).not.toContain('PORT');
});
