import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { Course } from '../course/course.ts';
import { fileNamesIn } from '../files/read.ts';
import { ENGINE } from '../paths.ts';
import type { Target } from './open-target.ts';

const CONFIG = join(ENGINE, 'server/survey/sgconfig.yml');
const SHIPPED_RULES = join(ENGINE, 'server/survey/rules');
const FILES_AT_ONCE = 1000;
const TIMEOUT_MS = 120_000;

/** `digest`: signatures with lines and members. `names`: only names, for each kind of thing. */
export type AstGrepView = 'digest' | 'names';
export type FileOutline = { file: string; lines: string[] };

export function outlineRules(course: Pick<Course, 'dir'>): string[] {
    return [SHIPPED_RULES, join(course.dir, 'rules')].flatMap((folder) =>
        fileNamesIn(folder, '')
            .filter((name) => /\.ya?ml$/.test(name))
            .map((name) => join(folder, name)),
    );
}

export function runAstGrep(target: Target, files: string[], view: AstGrepView, rules: string[]): FileOutline[] {
    const options = [
        '--config',
        CONFIG,
        ...rules.flatMap((file) => ['--outline-rules', file]),
        '--items',
        'structure',
        '--view',
        view,
        '--color',
        'never',
    ];
    // It would also take what is no text or larger than the tool reads.
    const readable = files.filter((file) => target.read(file) !== null);
    const outlines: FileOutline[] = [];
    for (let start = 0; start < readable.length; start += FILES_AT_ONCE) {
        outlines.push(
            ...outlineBatch(target.root, [...options, '--', ...readable.slice(start, start + FILES_AT_ONCE)]),
        );
    }
    // ast-grep reads files side by side and gives them in the order they are done.
    return outlines.sort((a, b) => (a.file < b.file ? -1 : 1));
}

function outlineBatch(root: string, args: string[]): FileOutline[] {
    const { status, stdout, stderr, error } = spawnSync(astGrepPath(), ['outline', ...args], {
        cwd: root,
        encoding: 'utf8',
        timeout: TIMEOUT_MS,
        maxBuffer: 1 << 28,
    });
    if (error) throw new Error(`ast-grep did not finish: ${error.message}`);
    if (status !== 0) throw new Error(`ast-grep failed: ${stderr.replace(/\s+/g, ' ').trim()}`);
    return stdout
        .split('\n\n')
        .map((block) => block.split('\n').filter(Boolean))
        .filter(([, first]) => first !== undefined && first !== 'nothing found')
        .map(([file, ...lines]) => ({ file, lines }));
}

/** The package puts its program in place with an install script, and npm runs none here. */
const astGrepPath = () => createRequire(import.meta.url).resolve(`@ast-grep/cli-linux-${process.arch}-gnu/ast-grep`);
