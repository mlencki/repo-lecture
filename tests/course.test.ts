import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { expect, test } from 'vitest';
import { listTargetFiles } from '../engine/server/target/tracked-files.ts';
import { resolveTargetFile } from '../engine/server/target/visible-file.ts';
import { copyDemo, course, type Env, lecture, scratch } from './helpers.ts';

const git = (target: string, ...args: string[]) => execFileSync('git', ['-C', target, ...args], { stdio: 'pipe' });

/** Runs a command that needs the course, as a person would: a wrong setting ends it with one line. */
function asked(env: Env) {
    const { status, stderr } = lecture(env, 'check');
    return { status, stderr };
}

test('the folders of an installation come from the environment and are made absolute; the course and its repository lie there under one name', () => {
    const { dir, target } = copyDemo();
    const [courses, repos] = [dir, target].map((path) => relative(process.cwd(), dirname(path)));
    const c = course({ LECTURE_COURSES: courses, LECTURE_REPOS: repos });
    expect(c).toMatchObject({
        dir,
        name: 'demo',
        target,
        targetName: 'demo',
        lessonsDir: join(dir, 'lessons'),
        buildDir: join(dir, 'build'),
        notesDir: join(dir, 'notes'),
    });
    expect(c.lessonFile('01-01-hello')).toBe(join(dir, 'lessons/01-01-hello.json'));
});

test('a course whose path has a space', () => {
    const { dir, env } = copyDemo('my course');
    expect(course(env).dir).toBe(dir);
});

test('a lesson id that is a path is refused', () => {
    const c = course(copyDemo().env);
    expect(() => c.lessonFile('../course')).toThrow();
    expect(() => c.lessonFile('01-01-hello/../../course')).toThrow();
});

test('a file of the target is located where it really is, and what leaves the target is refused in words', () => {
    const { dir, target, env } = copyDemo();
    const c = course(env);
    symlinkSync(join(dir, 'course.json'), join(target, 'leak'));
    symlinkSync(dir, join(target, 'out'));
    expect(resolveTargetFile(c.target, 'src/carts.js')).toEqual({ path: join(target, 'src/carts.js') });
    expect(
        ['../course.json', '/etc/hostname', 'leak', 'out/course.json', 'src/none.js', 'src', '.'].map((file) =>
            resolveTargetFile(c.target, file).refused?.slice(file.length + 1),
        ),
    ).toEqual([
        'is outside the target',
        'is outside the target',
        'is outside the target',
        'is outside the target',
        'is not in the target',
        'is not a file',
        'is not a file',
    ]);
});

test('where a folder will do, a folder of the target is given, the target itself too, and nothing outside it', () => {
    const { dir, target, env } = copyDemo();
    const c = course(env);
    symlinkSync(dir, join(target, 'out'));
    expect(resolveTargetFile(c.target, 'src/orders', { allowFolders: true }).path).toBe(join(target, 'src/orders'));
    expect(resolveTargetFile(c.target, '.', { allowFolders: true }).path).toBe(target);
    expect(resolveTargetFile(c.target, 'src/..', { allowFolders: true }).path).toBe(target);
    expect(
        ['..', 'out', 'out/lessons', 'src/none'].map((path) =>
            resolveTargetFile(c.target, path, { allowFolders: true }).refused?.slice(path.length + 1),
        ),
    ).toEqual(['is outside the target', 'is outside the target', 'is outside the target', 'is not in the target']);
});

test('no course: one line and exit 1', () => {
    expect(asked({ LECTURE_COURSES: scratch('empty') })).toEqual({ status: 1, stderr: 'there is no course yet\n' });
});

test('a repository that is not there, or is empty as Docker makes a path that does not exist: one line that says what to do', () => {
    const { target, env } = copyDemo();
    const says = {
        status: 1,
        stderr: `the repository of the course demo is not at ${target}: mount it there in compose.override.yaml and run docker compose up -d\n`,
    };
    rmSync(target, { recursive: true });
    expect(asked(env)).toEqual(says);
    mkdirSync(target);
    expect(asked(env)).toEqual(says);
});

test('a target without git: its files come from the disk, without what was installed or built', () => {
    const { target } = copyDemo();
    for (const folder of ['node_modules/x', 'src/.git', 'vendor/y', 'dist'])
        mkdirSync(join(target, folder), { recursive: true });
    for (const file of ['node_modules/x/index.js', 'src/.git/HEAD', 'vendor/y/z.php', 'dist/out.js', '.env.local'])
        writeFileSync(join(target, file), 'x');
    expect(listTargetFiles(target)).toEqual([
        'CHANGELOG.md',
        'README.md',
        'docs/shop.svg',
        'package.json',
        'src/app.js',
        'src/carts.js',
        'src/orders/create.js',
        'src/orders/store.js',
        'src/payments.js',
        'src/routes.js',
    ]);
});

test('a target that has git, when git cannot be asked, is not read from the disk in its place: what git ignores would be read too', () => {
    const said = /^git cannot list the files of the target: fatal: not a git repository/;
    const broken = copyDemo().target;
    mkdirSync(join(broken, '.git'));
    writeFileSync(join(broken, '.git/HEAD'), 'x');
    expect(() => listTargetFiles(broken)).toThrow(said);
    // A worktree or a submodule: its history lies elsewhere, here in a place that is not mounted.
    const elsewhere = copyDemo().target;
    writeFileSync(join(elsewhere, '.git'), 'gitdir: /not-mounted/.git/worktrees/x\n');
    expect(() => listTargetFiles(elsewhere)).toThrow(said);
});

test('a target with git: its files are what git tracks, named as they are written', () => {
    const { target } = copyDemo();
    writeFileSync(join(target, 'żółw.js'), '');
    writeFileSync(join(target, 'untracked.js'), '');
    git(target, 'init', '-q');
    git(target, 'add', 'README.md', 'żółw.js');
    expect(listTargetFiles(target)).toEqual(['README.md', 'żółw.js']);
});

test('listing the files of a target runs nothing the target configures', () => {
    const { dir, target } = copyDemo();
    git(target, 'init', '-q');
    git(target, 'add', '.');
    git(target, 'config', 'core.fsmonitor', `touch ${join(dir, 'ran')}; false`);
    expect(listTargetFiles(target)).toEqual([
        'CHANGELOG.md',
        'README.md',
        'docs/shop.svg',
        'package.json',
        'src/app.js',
        'src/carts.js',
        'src/orders/create.js',
        'src/orders/store.js',
        'src/payments.js',
        'src/routes.js',
    ]);
    expect(existsSync(join(dir, 'ran'))).toBe(false);
});

test.each(['', '  ', { a: 1 }, 7])(
    'a course.json whose name is no name (%j) leaves the course the name of its folder',
    (name) => {
        const { dir, env } = copyDemo();
        writeFileSync(join(dir, 'course.json'), JSON.stringify({ name }));
        expect(course(env).name).toBe(basename(dir));
    },
);
