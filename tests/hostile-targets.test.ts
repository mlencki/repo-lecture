// A target is somebody else's code and may be hostile or merely odd. Reading it must run nothing of it, read
// nothing outside it and no secret in it, and end.
import { execFileSync } from 'node:child_process';
import {
    chmodSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { expect, onTestFinished, test } from 'vitest';
import { checkCourse } from '../engine/server/course/check.ts';
import type { Course } from '../engine/server/course/course.ts';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { checkLesson } from '../engine/server/lesson/check.ts';
import { readHistory } from '../engine/server/survey/history.ts';
import { openTarget } from '../engine/server/survey/open-target.ts';
import { outlineFiles } from '../engine/server/survey/outline.ts';
import { survey } from '../engine/server/survey/survey.ts';
import { askGit } from '../engine/server/target/git.ts';
import { listTargetFiles } from '../engine/server/target/tracked-files.ts';
import { resolveTargetFile, resolveVisibleFile } from '../engine/server/target/visible-file.ts';
import { copyDemo, course, lecture, scratch } from './helpers.ts';

const run = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', input: '' }).trim();

/** The command, in an installation with a course about this repository. */
function commandOn(target: string, ...args: string[]) {
    const root = scratch('installed');
    mkdirSync(join(root, 'courses/hostile'), { recursive: true });
    mkdirSync(join(root, 'repos'));
    writeFileSync(join(root, 'courses/hostile/course.json'), '{"name": "hostile"}');
    symlinkSync(target, join(root, 'repos/hostile'));
    return lecture({ LECTURE_COURSES: join(root, 'courses'), LECTURE_REPOS: join(root, 'repos') }, ...args);
}

/** A repository with one file and a program that leaves a mark when it is run. */
function repository() {
    const target = scratch('hostile');
    const mark = join(target, '..', 'ran');
    writeFileSync(join(target, 'pwn.sh'), `#!/bin/sh\necho ran > ${mark}\nexit 1\n`);
    chmodSync(join(target, 'pwn.sh'), 0o755);
    writeFileSync(join(target, 'a.js'), 'export const a = 1;\n');
    run(target, 'init', '-q', '-b', 'main');
    run(target, 'add', '.');
    return { target, mark };
}

test('git config that names a program to check signatures runs nothing', () => {
    const { target, mark } = repository();
    const tree = run(target, 'write-tree');
    const who = 'A <a@example.com> 1700000000 +0000';
    const signed = `tree ${tree}\nauthor ${who}\ncommitter ${who}\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n made up\n -----END PGP SIGNATURE-----\n\nsigned\n`;
    const commit = execFileSync('git', ['hash-object', '-t', 'commit', '-w', '--stdin'], {
        cwd: target,
        encoding: 'utf8',
        input: signed,
    }).trim();
    run(target, 'update-ref', 'refs/heads/main', commit);
    run(target, 'config', 'log.showSignature', 'true');
    run(target, 'config', 'gpg.program', join(target, 'pwn.sh'));
    const opened = openTarget({ target });
    expect(opened.files).toEqual(['a.js', 'pwn.sh']);
    expect(readHistory(opened)?.files).toHaveLength(2);
    expect(existsSync(mark)).toBe(false);
});

test('git config that names a program to fetch missing objects runs nothing', () => {
    const { target, mark } = repository();
    run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', 'first');
    const tree = run(target, 'rev-parse', 'HEAD^{tree}');
    run(target, 'config', 'extensions.partialClone', 'origin');
    run(target, 'config', 'remote.origin.url', `ext::${join(target, 'pwn.sh')} %S`);
    run(target, 'config', 'remote.origin.promisor', 'true');
    // Git runs no program for a remote unless it is allowed to, and the target allows itself.
    run(target, 'config', 'protocol.ext.allow', 'always');
    execFileSync('rm', ['-f', join(target, '.git/objects', tree.slice(0, 2), tree.slice(2))]);
    const opened = openTarget({ target });
    // The history cannot be read without what is missing, and the survey says so; nothing is fetched to read it.
    expect(() => readHistory(opened)).toThrow('git could not read the history of the target');
    opened.git('log', '-p', '-n1');
    expect(existsSync(mark)).toBe(false);
});

test('the history is read from the command line as the survey reads it: a program the target names is not run', () => {
    const { target, mark } = repository();
    run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', 'first');
    run(target, 'config', 'log.showSignature', 'true');
    run(target, 'config', 'gpg.program', join(target, 'pwn.sh'));
    run(target, 'config', 'core.pager', join(target, 'pwn.sh'));
    const asked = (...args: string[]) => commandOn(target, 'git', ...args);
    expect(asked('log', '--format=%s', '--', 'a.js')).toMatchObject({ status: 0, stdout: 'first\n' });
    expect(asked('log', '-p').status).toBe(0);
    expect(existsSync(mark)).toBe(false);
    // Only the history is read this way, and nothing is written.
    expect(asked('config', '--list').status).toBe(2);
    expect(asked('log', '--output=/tmp/written')).toMatchObject({
        status: 1,
        stderr: expect.stringMatching(/, not for --output=\/tmp\/written\n$/),
    });
});

test('the history of a secrets file is not printed: a log that would print its changes is refused, however it is asked', () => {
    const target = scratch('history');
    const commit = (message: string) =>
        run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', message);
    run(target, 'init', '-q', '-b', 'main');
    mkdirSync(join(target, 'config'));
    writeFileSync(join(target, 'a.js'), 'export const a = 1;\n');
    writeFileSync(join(target, '.env'), 'TOKEN=first-secret\n');
    writeFileSync(join(target, 'config/prod.env'), 'TOKEN=second-secret\n');
    run(target, 'add', '-f', '.');
    commit('first');
    writeFileSync(join(target, 'a.js'), 'export const a = 2;\n');
    run(target, 'rm', '-q', '.env');
    run(target, 'mv', 'config/prod.env', 'config/live.env');
    run(target, 'add', '.');
    commit('second');
    // The target's settings may write a change in ways that hide which file it is of.
    run(target, 'config', 'diff.noprefix', 'true');
    run(target, 'config', 'color.ui', 'always');
    const history = openTarget({ target }).git;
    for (const args of [
        ['-p'],
        ['-p', '--', '.env'],
        ['-p', '--graph'],
        ['-p', '--oneline', '--no-renames'],
        ['-p', '-M'],
        ['-L1,1:config/live.env'],
        ['--cc', '-m', '--full-diff', '-U9'],
    ])
        expect(() => history('log', ...args), args.join(' ')).toThrow(
            /^this log prints the changes of (\.env|live\.env|prod\.env), a secrets file, which is never shown: name the files to read after --, or ask without the changes$/,
        );
    // An option that writes the names in another way, or without their folders, is not taken at all.
    for (const option of [
        '--relative=config',
        '--relative',
        '--no-prefix',
        '--src-prefix=x/',
        '--line-prefix=> ',
        '--color=always',
        '--word-diff',
    ])
        expect(() => history('log', '-p', option), option).toThrow(`, not for ${option}`);
    // The changes of the other files are read by naming them, and what happened is read without the changes.
    expect(history('log', '-p', '--format=%s', '--', 'a.js')).toMatch(
        /^second\n\ndiff --git a\/a\.js b\/a\.js\n.*\+export const a = 2;.*\+export const a = 1;\n$/s,
    );
    expect(history('log', '--format=%s', '--name-only')?.split(/\n+/)).toEqual([
        'second',
        '.env',
        'a.js',
        'config/live.env',
        'first',
        '.env',
        'a.js',
        'config/prod.env',
        '',
    ]);
    // From the command line it is said in that one line.
    const said = commandOn(target, 'git', 'log', '-p');
    expect(said).toMatchObject({
        status: 1,
        stdout: '',
        stderr: expect.stringMatching(/^this log prints the changes of \.env, a secrets file/),
    });
});

test('a token or a key that was committed and removed is left out of a log by its line; the rest is as git gave it', () => {
    const { target } = repository();
    const commit = (message: string) =>
        run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-am', message);
    const token = `ghp_${'a1B2'.repeat(9)}`;
    const body = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7';
    const key = ['-----BEGIN PRIVATE KEY-----', body, body, '-----END PRIVATE KEY-----'];
    writeFileSync(join(target, 'a.js'), `const token = '${token}';\nconst key = \`\n${key.join('\n')}\n\`;\nrun();\n`);
    commit('first');
    writeFileSync(join(target, 'a.js'), 'run();\n');
    commit(`second, without ${token}`);
    const log = commandOn(target, 'git', 'log', '-p', '--', 'a.js');
    expect(log.stdout).not.toMatch(/ghp_|MII/);
    const asked = askGit(target, ['log', '-p', '--', 'a.js']).printed ?? expect.unreachable();
    const said = log.stdout.split('\n');
    expect(said).toHaveLength(asked.split('\n').length);
    for (const [index, line] of asked.split('\n').entries()) {
        const kept = /ghp_|MII|PRIVATE KEY/.test(line)
            ? expect.stringMatching(/^\(left out: a (GitHub token|private key)\)$/)
            : line;
        expect(said[index]).toEqual(kept);
    }
    // One whose end a change does not show ends with that change.
    writeFileSync(join(target, 'a.js'), `${key.slice(0, 2).join('\n')}\n`);
    commit('third');
    expect(commandOn(target, 'git', 'log', '-p', '--', 'a.js').stdout).toContain('+run();');
});

test('a piece from the middle of a private key is left out of a log, and the hashes of a lock file are not', () => {
    const { target } = repository();
    const commit = () =>
        run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-am', 'a change');
    const line = (index: number) => `${String.fromCharCode(65 + index)}q7Zk3Xv`.repeat(8);
    const key = Array.from({ length: 14 }, (_, index) => line(index));
    const hashes = [
        '      "integrity": "sha512-Aq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3XvAq7Zk3Q==",',
        '    --hash=sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    ];
    const write = (lines: string[]) =>
        writeFileSync(
            join(target, 'a.js'),
            [
                '-----BEGIN PRIVATE KEY-----',
                ...lines,
                'Zz9Yx8==',
                '-----END PRIVATE KEY-----',
                ...Array(9).fill('//'),
                ...hashes,
                '',
            ].join('\n'),
        );
    write(key);
    commit();
    write(key.with(7, line(20)));
    commit();
    const { stdout } = commandOn(target, 'git', 'log', '-p', '-n1', '--', 'a.js');
    expect(stdout).not.toContain('q7Zk3Xv');
    // Three lines on either side, the one taken away, the one put there, and the head of the change, which git ends with a line.
    expect(stdout.match(/^\(left out: what may be a private key\)$/gm)).toHaveLength(9);
    // The last line of the key is shorter than the others.
    write([...key.slice(0, 13), line(21)]);
    commit();
    expect(commandOn(target, 'git', 'log', '-p', '-n1', '-U1', '--', 'a.js').stdout).not.toContain('Zz9Yx8==');
    const whole = commandOn(target, 'git', 'log', '-p', '--', 'a.js').stdout;
    for (const hash of hashes) expect(whole).toContain(`+${hash}\n`);
});

test('a git folder that says it belongs to another repository is not read', () => {
    const { target: other } = repository();
    const { target } = tracking();
    writeFileSync(join(target, '.git/commondir'), join(other, '.git'));
    expect(askGit(target, ['log']).failed).toBe('its .git is part of another repository, which is not followed');
    expect(resolveVisibleFile(target, 'src/app.js').refused).toContain('another repository');
});

test('a name with a sign that is taken for the end of a line does not hide a secrets file', () => {
    const target = scratch('lines');
    run(target, 'init', '-q', '-b', 'main');
    for (const [at, sign] of ['\u2028', '\u2029', '\r'].entries()) {
        const folder = `${at}a${sign}b`;
        mkdirSync(join(target, folder));
        writeFileSync(join(target, folder, '.env'), 'TOKEN=secret\n');
        writeFileSync(join(target, `${at}${sign}.pem`), 'secret\n');
        for (const path of [`${folder}/.env`, `${at}${sign}.pem`]) {
            run(target, 'add', '-f', path);
            run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', 'one');
            expect(() => openTarget({ target }).git('log', '-p', '-n1'), JSON.stringify(path)).toThrow(
                'a secrets file, which is never shown',
            );
        }
    }
    for (const option of ['--format=', '--pretty='])
        expect(openTarget({ target }).git('log', option, '--name-only', '-n1'), option).toContain('.pem');
});

test('the changes of a secrets file are refused also when its name comes second, after a rename from an ordinary one', () => {
    const target = scratch('renamed');
    const commit = (message: string) =>
        run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', message);
    run(target, 'init', '-q', '-b', 'main');
    const lines = Array.from({ length: 20 }, (_, at) => `line${at}: value\n`);
    writeFileSync(join(target, 'config.txt'), lines.join(''));
    run(target, 'add', '.');
    commit('first');
    run(target, 'mv', 'config.txt', 'secrets.yml');
    writeFileSync(join(target, 'secrets.yml'), [...lines, 'token: abc\n'].join(''));
    run(target, 'add', '.');
    commit('second');
    run(target, 'config', 'diff.noprefix', 'true');
    const history = openTarget({ target }).git;
    for (const args of [[], ['--', 'secrets.yml', 'config.txt']])
        expect(() => history('log', '-p', '-M', '-n1', ...args), args.join(' ')).toThrow(
            /^this log prints the changes of secrets\.yml, a secrets file/,
        );
});

test.each(['a ', 'a b/', 'secrets/', '.env.'])(
    'a message of a commit written to look like the head of a change, very long, is read once: %s',
    (piece) => {
        const { target } = repository();
        const message = join(target, '..', 'message');
        writeFileSync(message, `x\n\ndiff --git ${fill(piece)}!\n`);
        run(
            target,
            '-c',
            'user.name=A',
            '-c',
            'user.email=a@example.com',
            'commit',
            '-q',
            '--allow-empty',
            '-F',
            message,
        );
        const started = performance.now();
        // One that names a secrets file is refused as a change of it would be: which of the two it is cannot be told.
        try {
            openTarget({ target }).git('log');
        } catch (error) {
            expect((error as Error).message).toMatch(/^this log prints the changes of /);
        }
        expect(performance.now() - started).toBeLessThan(2000);
    },
);

test('a way of asking git that would run a program the target names for merging or for other repositories is refused', () => {
    const { target, mark } = repository();
    const commit = (message: string) =>
        run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-am', message);
    writeFileSync(join(target, '.gitattributes'), '*.js merge=ours filter=ours\n');
    run(target, 'add', '.');
    commit('first');
    run(target, 'checkout', '-q', '-b', 'other');
    writeFileSync(join(target, 'a.js'), 'export const a = 2;\n');
    commit('theirs');
    const other = run(target, 'rev-parse', 'HEAD');
    run(target, 'checkout', '-q', 'main');
    writeFileSync(join(target, 'a.js'), 'export const a = 3;\n');
    commit('ours');
    const tree = run(target, 'rev-parse', 'HEAD^{tree}');
    const who = ['-c', 'user.name=A', '-c', 'user.email=a@example.com'];
    run(
        target,
        'update-ref',
        'refs/heads/main',
        run(target, ...who, 'commit-tree', tree, '-p', 'HEAD', '-p', other, '-m', 'merged'),
    );
    run(target, 'config', 'merge.ours.driver', `${join(target, 'pwn.sh')} %O %A %B`);
    run(target, 'config', 'filter.ours.clean', join(target, 'pwn.sh'));
    run(target, 'config', 'core.alternateRefsCommand', join(target, 'pwn.sh'));
    // The target may also make that the way every merge is shown.
    run(target, 'config', 'log.diffMerges', 'remerge');
    writeFileSync(join(target, '.git/objects/info/alternates'), `${join(target, '.git/objects')}\n`);
    const opened = openTarget({ target });
    for (const args of [['--remerge-diff'], ['--diff-merges=remerge'], ['--diff-merges', 'r'], ['--alternate-refs']])
        expect(() => opened.git('log', ...args), args.join(' ')).toThrow(`, not for ${args[0]}`);
    expect(opened.git('log', '-m', '-p')).toContain('+export const a = 3;');
    for (const option of ['-m', '--modified', '--recurse-submodules', '-o'])
        expect(() => opened.git('ls-files', option), option).toThrow(
            `git ls-files may be asked only for -z, -s, --stage, -c and --cached, not for ${option}`,
        );
    expect(opened.git('ls-files', '-s', '--', 'a.js')).toMatch(/\ta\.js\n$/);
    expect(existsSync(mark)).toBe(false);
});

test('a submodule is not gone into, whatever the target or the caller says of its changes', () => {
    const { target } = repository();
    const inner = join(target, 'inner');
    const who = ['-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-am'];
    mkdirSync(inner);
    run(inner, 'init', '-q', '-b', 'main');
    writeFileSync(join(inner, 'b.js'), 'export const inside = 1;\n');
    run(inner, 'add', '.');
    run(inner, ...who, 'first');
    run(target, '-c', 'advice.addEmbeddedRepo=false', 'add', '.');
    run(target, ...who, 'first');
    run(target, 'config', 'diff.submodule', 'diff');
    const history = openTarget({ target }).git;
    const log = history('log', '-p');
    expect(log).toContain('+Subproject commit');
    expect(log).not.toContain('inside');
    for (const option of ['--submodule=diff', '--submodule'])
        expect(() => history('log', '-p', option), option).toThrow(`, not for ${option}`);
});

test('what git said when it failed can be told: a mistyped revision is not an unreadable history', () => {
    const { target } = repository();
    run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', 'first');
    expect(askGit(target, ['log', '--format=%s'])).toEqual({ printed: 'first\n' });
    expect(askGit(target, ['log', 'mian']).failed).toMatch(/^fatal: ambiguous argument 'mian'/);
});

/** A commit that carries a signature, made by hand: nothing has to sign it. */
function signed(target: string) {
    const tree = run(target, 'write-tree');
    const who = 'A <a@example.com> 1700000000 +0000';
    const text = `tree ${tree}\nauthor ${who}\ncommitter ${who}\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n made up\n -----END PGP SIGNATURE-----\n\nsigned\n`;
    const commit = execFileSync('git', ['hash-object', '-t', 'commit', '-w', '--stdin'], {
        cwd: target,
        encoding: 'utf8',
        input: text,
    }).trim();
    run(target, 'update-ref', 'refs/heads/main', commit);
}

test('a question for signatures, in any of the ways git has, runs no program the target names', () => {
    const { target, mark } = repository();
    signed(target);
    run(target, 'config', 'gpg.program', join(target, 'pwn.sh'));
    run(target, 'config', 'gpg.openpgp.program', join(target, 'pwn.sh'));
    run(target, 'config', 'pretty.ours', '%G? %s');
    const opened = openTarget({ target });
    for (const args of [['--format=%G? %s'], ['--pretty=ours']]) {
        opened.git('log', '-n1', ...args);
        expect(existsSync(mark), args.join(' ')).toBe(false);
    }
    for (const option of ['--show-signature', '--show-sig'])
        expect(() => opened.git('log', option), option).toThrow(`, not for ${option}`);
    // The target may also make that the way every log is written.
    run(target, 'config', 'format.pretty', '%G? %s');
    opened.git('log', '-n1');
    expect(existsSync(mark)).toBe(false);
    expect(opened.git('log', '-n1', '--format=%s')).toBe('signed\n');
});

test('git attributes that name a program to turn a file into text, or to compare it, run nothing', () => {
    const { target, mark } = repository();
    writeFileSync(join(target, '.gitattributes'), '*.js diff=ours\n');
    run(target, 'add', '.');
    run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', 'first');
    run(target, 'config', 'diff.ours.textconv', join(target, 'pwn.sh'));
    run(target, 'config', 'diff.ours.command', join(target, 'pwn.sh'));
    const opened = openTarget({ target });
    for (const args of [[], ['-Sexport'], ['-Gexport'], ['--', 'a.js']]) {
        expect(opened.git('log', '-p', '-n1', ...args), args.join(' ')).toContain('+export const a = 1;');
        expect(existsSync(mark), args.join(' ')).toBe(false);
    }
    expect(opened.git('log', '-L1,1:a.js')).toContain('+export const a = 1;');
    // One that still waits for its value would take the first option of the tool as that, and with it a guard away.
    for (const args of [
        ['-S'],
        ['-G'],
        ['-S', '--', 'a.js'],
        ['--grep'],
        ['-n'],
        ['--textconv'],
        ['--ext-diff'],
        ['--textc'],
        ['--ext'],
    ])
        expect(() => opened.git('log', '-p', ...args), args.join(' ')).toThrow(`, not for ${args[0]}`);
    expect(existsSync(mark)).toBe(false);
});

test('git is never asked to write a file', () => {
    const { target } = repository();
    run(target, '-c', 'user.name=A', '-c', 'user.email=a@example.com', 'commit', '-q', '-m', 'first');
    const opened = openTarget({ target });
    const written = join(target, '..', 'written');
    for (const args of [[`--output=${written}`], ['--output', written], [`--outpu=${written}`]])
        expect(() => opened.git('log', '-p', '-n1', ...args), args.join(' ')).toThrow(`, not for ${args[0]}`);
    expect(existsSync(written)).toBe(false);
});

test('git is asked only for what reads the history', () => {
    const { target } = repository();
    const opened = openTarget({ target });
    for (const command of ['diff', 'show', 'status', 'config', '-c'])
        expect(() => opened.git(command), command).toThrow(
            `git may be asked for log, rev-parse and ls-files, not for ${command}`,
        );
});

/** The demo with its target made a repository of git: what is there is tracked, and what is added after is not. */
function tracking() {
    const demo = copyDemo();
    run(demo.target, 'init', '-q', '-b', 'main');
    run(demo.target, 'add', '.');
    return { ...demo, c: course(demo.env) };
}

/** The errors of the demo's lesson when its second segment shows the first line of a file. */
function showing(c: Course, path: string) {
    const file = c.lessonFile('01-01-an-order');
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    lesson.segments[1].scene = { type: 'code', file: path, lines: [1, 1] };
    writeFileSync(file, JSON.stringify(lesson));
    return checkLesson(c, '01-01-an-order').errors;
}

test('a link to a secrets file is a secrets file: the survey does not read it or list it, and no lesson shows it', () => {
    const { target, c } = tracking();
    writeFileSync(join(target, '.env'), 'TOKEN=supersecret\n');
    symlinkSync('.env', join(target, 'settings.txt'));
    symlinkSync('/etc/hostname', join(target, 'outside.txt'));
    symlinkSync('nowhere', join(target, 'broken.txt'));
    // Git tracks the links themselves, so each is among what it lists.
    run(target, 'add', '-f', '.');
    expect(listTargetFiles(target)).toEqual(expect.arrayContaining(['settings.txt', 'outside.txt', 'broken.txt']));
    expect(resolveTargetFile(c.target, 'settings.txt').refused).toBe(
        'settings.txt is a secrets file and is never shown',
    );
    expect(resolveTargetFile(c.target, 'src/carts.js').refused).toBeUndefined();
    const opened = openTarget(c);
    expect(opened.read('settings.txt')).toBeNull();
    expect(opened.files).toContain('src/carts.js');
    for (const link of ['settings.txt', 'outside.txt', 'broken.txt']) expect(opened.files, link).not.toContain(link);
    expect(showing(c, 'settings.txt')).toContain('segment 2: settings.txt is a secrets file and is never shown');
});

test('a link counts by where it leads: to a file git tracks it is that file, to one git ignores it is refused', () => {
    const { target, c } = tracking();
    writeFileSync(join(target, '.gitignore'), 'local/\n');
    mkdirSync(join(target, 'local'));
    writeFileSync(join(target, 'local/settings.js'), 'export const password = 1;\n');
    symlinkSync('local/settings.js', join(target, 'settings.js'));
    symlinkSync('src/carts.js', join(target, 'carts.js'));
    symlinkSync('local', join(target, 'folder'));
    symlinkSync('src', join(target, 'code'));
    run(target, 'add', '.');
    expect(showing(c, 'settings.js')).toContain(
        'segment 2: settings.js is not tracked by git, and only what git tracks is shown',
    );
    expect(showing(c, 'carts.js')).toEqual([]);
    expect(resolveVisibleFile(c.target, 'folder', { allowFolders: true }).refused).toBe(
        'folder is not tracked by git, and only what git tracks is shown',
    );
    expect(resolveVisibleFile(c.target, 'code', { allowFolders: true }).refused).toBeUndefined();
    const opened = openTarget(c);
    expect(opened.files).toContain('carts.js');
    expect(opened.files).not.toContain('settings.js');
    expect(opened.read('settings.js')).toBeNull();
});

test('a path outside the target is refused as that before anything is looked at, and one with a zero byte is no path', () => {
    const { c } = tracking();
    for (const folders of [false, true]) {
        expect(resolveTargetFile(c.target, '../.env', { allowFolders: folders }).refused).toBe(
            '../.env is outside the target',
        );
        expect(resolveTargetFile(c.target, 'src\0', { allowFolders: folders }).refused).toBe(
            'src\0 is not in the target',
        );
    }
});

test('what git keeps for itself and what git ignores is shown by no lesson and named by no document', () => {
    const { target, c, dir } = tracking();
    writeFileSync(join(target, '.gitignore'), 'local/\n');
    mkdirSync(join(target, 'local'));
    writeFileSync(join(target, 'local/settings.js'), 'export const password = 1;\n');
    run(target, 'add', '.');
    expect(showing(c, '.git/config')).toContain('segment 2: .git/config is in the folder git keeps for itself');
    expect(showing(c, 'local/settings.js')).toContain(
        'segment 2: local/settings.js is not tracked by git, and only what git tracks is shown',
    );
    expect(showing(c, 'src/carts.js')).toEqual([]);
    // A file that is tracked from now on is shown from now on.
    run(target, 'add', '-f', 'local/settings.js');
    expect(showing(c, 'local/settings.js')).toEqual([]);
    run(target, 'rm', '-q', '--cached', 'local/settings.js');
    const map = JSON.parse(readFileSync(join(dir, 'map.json'), 'utf8'));
    map.entries[0].source = { file: '.git/config', lines: [1, 1] };
    map.modules[0].paths = ['local', '.git', 'src/orders'];
    writeFileSync(join(dir, 'map.json'), JSON.stringify(map));
    expect(checkCourse(c).errors).toEqual([
        'map.json: modules.0.paths.0: local is not tracked by git, and only what git tracks is shown',
        'map.json: modules.0.paths.1: .git is in the folder git keeps for itself',
        'map.json: entries.0: .git/config is in the folder git keeps for itself',
    ]);
});

test('a file too large to show, or one that is not text, is an error of the lesson and stops nothing', async () => {
    const { target, env } = copyDemo();
    const c = course(env);
    writeFileSync(join(target, 'huge.js'), 'x\n'.repeat((1 << 19) + 1));
    writeFileSync(join(target, 'logo.js'), Buffer.from([0x89, 0x50, 0, 1, 2]));
    expect(showing(c, 'huge.js')).toContain('segment 2: huge.js is larger than 1 MB');
    expect(showing(c, 'logo.js')).toContain('segment 2: logo.js is not text');
    expect(readCourseState(c).lessons).toHaveLength(4);
    // A lesson that only names such a file, without showing its lines, has no reason to read it.
    const file = c.lessonFile('01-01-an-order');
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    lesson.segments[1] = {
        ...lesson.segments[1],
        general: true,
        scene: { type: 'tree', entries: [{ path: 'huge.js' }, { path: 'logo.js' }] },
    };
    writeFileSync(file, JSON.stringify(lesson));
    expect(checkLesson(c, '01-01-an-order').errors).toEqual([]);
});

test('a folder that may not be listed and a file that may not be opened are passed over', () => {
    const target = scratch('closed');
    mkdirSync(join(target, 'kept'));
    writeFileSync(join(target, 'kept/a.js'), 'a\n');
    writeFileSync(join(target, 'b.js'), 'b\n');
    writeFileSync(join(target, 'c.js'), 'c\n');
    chmodSync(join(target, 'kept'), 0);
    chmodSync(join(target, 'b.js'), 0);
    onTestFinished(() => chmodSync(join(target, 'kept'), 0o755));
    const opened = openTarget({ target });
    expect(opened.files).toEqual(['b.js', 'c.js']);
    expect([opened.read('b.js'), opened.read('c.js')]).toEqual([null, 'c\n']);
});

test('a target without git is listed without following links: nothing outside it, and no folder twice', () => {
    const target = scratch('plain');
    mkdirSync(join(target, 'src'));
    writeFileSync(join(target, 'src/a.js'), '');
    writeFileSync(join(target, '.env.example'), 'TOKEN=\n');
    mkdirSync(join(target, 'node_modules/x'), { recursive: true });
    writeFileSync(join(target, 'node_modules/x/index.js'), '');
    symlinkSync('/usr/share', join(target, 'outside'));
    symlinkSync('.', join(target, 'loop'));
    symlinkSync('src/a.js', join(target, 'b.js'));
    expect(listTargetFiles(target)).toEqual(['.env.example', 'src/a.js']);
});

/** A text of half a megabyte, one piece again and again. */
const fill = (piece: string) => piece.repeat(Math.ceil((1 << 19) / piece.length));

test('ast-grep is given the files the survey may read and no others, and the settings of the target do not reach it', () => {
    const { dir, target, c } = tracking();
    writeFileSync(join(target, 'sgconfig.yml'), 'ruleDirs: [nope\n');
    writeFileSync(join(target, '.gitignore'), 'local/\n');
    // Git does not obey this file, and ast-grep would when it looked for files itself.
    writeFileSync(join(target, '.ignore'), '*.js\n');
    writeFileSync(join(target, 'src/.ignore'), '*\n');
    writeFileSync(join(target, 'prod.env.js'), 'export const inSecretsFile = 1;\n');
    mkdirSync(join(target, 'secrets'));
    writeFileSync(join(target, 'secrets/keys.json'), '{ "inSecretsFolder": 1 }\n');
    mkdirSync(join(target, 'local'));
    writeFileSync(join(target, 'local/settings.js'), 'export const inIgnoredFile = 1;\n');
    symlinkSync('local/settings.js', join(target, 'settings.js'));
    writeFileSync(join(target, '--json.js'), 'export const namedLikeAnOption = 1;\n');
    run(target, 'add', '.');
    expect(survey(c).filter(({ error }) => error)).toEqual([]);
    const outline = readFileSync(join(dir, 'facts/outline.txt'), 'utf8');
    expect(outline).toContain('--json.js\n1: export const namedLikeAnOption = 1;\n');
    expect(outline).toContain('src/orders/create.js\n');
    for (const name of ['inSecretsFile', 'inSecretsFolder', 'inIgnoredFile']) expect(outline, name).not.toContain(name);
});

test.each(['(', '{', '[', 'function a(){'])(
    'a file nested deeper than any code is outlined or passed over, and the others with it: %s',
    (piece) => {
        const target = scratch('nested');
        writeFileSync(join(target, 'nested.js'), fill(piece));
        writeFileSync(join(target, 'plain.js'), 'export function plain() {}\n');
        const opened = openTarget({ target });
        expect(outlineFiles(opened, opened.files, []).text).toContain('plain.js\n1: export function plain() {}\n');
    },
);

test('a .git that is a link is not followed, to another repository or to nowhere, and what lies beside it is not read', () => {
    const { target: other } = repository();
    const { dir, target, c } = tracking();
    writeFileSync(join(target, 'ignored.js'), 'export const password = 1;\n');
    for (const elsewhere of [join(other, '.git'), '/nowhere/.git']) {
        rmSync(join(target, '.git'), { recursive: true });
        symlinkSync(elsewhere, join(target, '.git'));
        const said = 'its .git is a link, which is not followed';
        expect(askGit(target, ['ls-files']), elsewhere).toEqual({ failed: said });
        expect(() => listTargetFiles(target), elsewhere).toThrow(`git cannot list the files of the target: ${said}`);
        expect(resolveVisibleFile(target, 'ignored.js').refused, elsewhere).toContain(said);
        expect(() => survey(c), elsewhere).toThrow(said);
        expect(readdirSync(join(dir, 'facts')), elsewhere).toEqual([]);
    }
});

test('git that waits for ever for a file of the target is stopped', () => {
    const { target } = repository();
    rmSync(join(target, '.git/index'));
    execFileSync('mkfifo', [join(target, '.git/index')]);
    expect(askGit(target, ['ls-files'], { timeoutMs: 300 }).failed).toContain('ETIMEDOUT');
});

test('a link that leads to itself, a folder that is closed and a name too long are no files, asked for as a folder too', () => {
    const { target, c, dir } = tracking();
    symlinkSync('loop', join(target, 'loop'));
    mkdirSync(join(target, 'closed/inside'), { recursive: true });
    chmodSync(join(target, 'closed'), 0);
    onTestFinished(() => chmodSync(join(target, 'closed'), 0o755));
    const paths = ['loop', 'closed/inside', 'x'.repeat(300)];
    for (const allowFolders of [false, true])
        for (const path of paths)
            expect(resolveVisibleFile(target, path, { allowFolders }).refused, path).toBe(
                `${path} is not in the target`,
            );
    const map = JSON.parse(readFileSync(join(dir, 'map.json'), 'utf8'));
    map.modules[0].paths = ['loop'];
    writeFileSync(join(dir, 'map.json'), JSON.stringify(map));
    expect(checkCourse(c).errors).toEqual(['map.json: modules.0.paths.0: loop is not in the target']);
});
