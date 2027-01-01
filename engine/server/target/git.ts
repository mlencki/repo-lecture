// The one place git is run in a target. Its own git settings may name programs to run: a pager, a watcher of files, a
// check of signatures, a fetch, a conversion to text. Reading must run none of them, so each is switched off here,
// whatever the caller asks for.
import { execFileSync } from 'node:child_process';
import { findForeignGitFolder } from './git-folder.ts';
import { assertOnlyReads } from './git-options.ts';
import { isSecret } from './secret-files.ts';

const SAFE_SETTINGS = [
    'core.fsmonitor=false',
    'diff.external=',
    // A submodule is a repository with settings of its own.
    'submodule.recurse=false',
    // Showing a merge by merging again runs the program that merges.
    'log.diffMerges=separate',
    'log.showSignature=false',
    // A second lock beside GIT_NO_LAZY_FETCH. `ext` runs a program and is named by itself: what a target says of
    // one protocol counts for more than what is said of all.
    'protocol.allow=never',
    'protocol.ext.allow=never',
    'core.quotePath=false',
    // An argument, a placeholder or a format of the target can ask for a signature, so the checking programs are
    // named away, and the target does not choose how a log is written.
    'gpg.program=',
    'gpg.openpgp.program=',
    'gpg.ssh.program=',
    'gpg.x509.program=',
    'format.pretty=medium',
];

// The programs that compare or convert a file are set per file, under names the target chooses, which no setting
// above reaches. The rest keeps the heads `findChangedSecret` reads free of colours and other prefixes, with each
// file named whole.
const SAFE_LOG_OPTIONS = [
    '--no-textconv',
    '--no-ext-diff',
    '--submodule=short',
    '--no-color',
    '--no-relative',
    '--src-prefix=a/',
    '--dst-prefix=b/',
];

/** A repository can hold what git waits for without end, such as a pipe in place of its index. */
const TIMEOUT_MS = 120_000;

type GitResult = { printed: string; failed?: undefined } | { printed?: undefined; failed: string };

export function askGit(target: string, args: string[], { timeoutMs = TIMEOUT_MS } = {}): GitResult {
    assertOnlyReads(args);
    const result = runGit(target, args[0] === 'log' ? withSafeLogOptions(args) : args, timeoutMs);
    const secret = result.printed === undefined ? undefined : findChangedSecret(result.printed);
    if (secret)
        throw new Error(
            `this log prints the changes of ${secret}, a secrets file, which is never shown: name the files to read after --, or ask without the changes`,
        );
    return result;
}

/** Null without a repository, and when the command failed. */
export const gitOutput = (target: string, ...args: string[]): string | null => askGit(target, args).printed ?? null;

/** Of two options that disagree git takes the last one, so ours come after the caller's. */
function withSafeLogOptions(args: string[]): string[] {
    const paths = args.indexOf('--');
    if (paths < 0) return [...args, ...SAFE_LOG_OPTIONS];
    return [...args.slice(0, paths), ...SAFE_LOG_OPTIONS, ...args.slice(paths)];
}

function runGit(target: string, args: string[], timeoutMs: number): GitResult {
    const foreign = findForeignGitFolder(target);
    if (foreign) return { failed: foreign };
    const settings = SAFE_SETTINGS.flatMap((setting) => ['-c', setting]);
    try {
        const printed = execFileSync('git', ['--no-pager', ...settings, '-C', target, ...args], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
            maxBuffer: 1 << 28,
            timeout: timeoutMs,
            env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' },
        });
        return { printed };
    } catch (error) {
        const { stderr, message } = error as Error & { stderr?: string };
        return { failed: (stderr || message).trim().split('\n')[0] };
    }
}

/**
 * A log with changes holds what the files held, also of a file that is long gone. The head of each file's changes
 * names it, whatever stands before it on the line: `diff --git a/.env b/.env`, `| diff --cc .env`.
 */
function findChangedSecret(printed: string): string | undefined {
    for (const [, names] of printed.matchAll(/diff --(?:git|cc|combined) ([^\n]*)/g)) {
        // Only a line break ends the head: a name may hold any other sign, and stands in quotes when it is unusual.
        // The second name ends the line, the first ends before the prefix of the second.
        const line = names.replaceAll('"', '');
        const secret = [line, ...line.split(' b/')].find(isSecret);
        if (secret) return secret.slice(secret.lastIndexOf('/') + 1);
    }
}
