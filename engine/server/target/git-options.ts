// What git may be asked about a target. Some of its commands and options run a program, write a file or hide the name
// of a secrets file, and every version brings new ones: what is not listed here is refused.

const COMMANDS = ['log', 'rev-parse', 'ls-files'];

const listOptions = (text: string): string[] => text.trim().split(/\s+/);

const LOG_OPTIONS = listOptions(`
    --all --branches --tags --remotes
    --first-parent --merges --no-merges --follow --full-history
    -i -E -F --all-match --invert-grep --pickaxe-all --pickaxe-regex
    --reverse --topo-order --date-order
    --oneline --pretty --pretty= --format= --abbrev-commit
    --decorate --no-decorate --graph --parents
    -p -u --patch -s --no-patch
    --stat --shortstat --numstat --summary --raw --name-only --name-status
    -m -c --cc -w -b -M -C --find-renames --no-renames --full-diff
`);

// The value is written on to the option: one that waits for its value would swallow the option `askGit` puts after it.
const LOG_OPTIONS_WITH_VALUE = listOptions(`
    -n --max-count= --skip=
    --since= --after= --until= --before=
    --author= --committer= --grep=
    -S -G -L --diff-filter=
    --format= --pretty= --date= --abbrev= --decorate= --stat=
    -U --unified= -M -C
`);
const OPTIONS: Record<string, string[]> = {
    log: LOG_OPTIONS,
    'ls-files': ['-z', '-s', '--stage', '-c', '--cached'],
    'rev-parse': ['-q', '--quiet', '--verify', '--short', '--abbrev-ref', '--is-shallow-repository'],
};
const COUNT_OPTION = /^-\d+$/;

export function assertOnlyReads([command, ...args]: string[]): void {
    if (!COMMANDS.includes(command))
        throw new Error(`git may be asked for ${joinWithAnd(COMMANDS)}, not for ${command}`);
    const refused = optionsIn(args).find((option) => !isAllowed(command, option));
    if (refused)
        throw new Error(
            `git ${command} may be asked only for ${joinWithAnd(allowedOptions(command))}, not for ${refused}`,
        );
}

/** What follows `--` are names of files. */
function optionsIn(args: string[]): string[] {
    const end = args.indexOf('--');
    return (end < 0 ? args : args.slice(0, end)).filter((arg) => arg.startsWith('-'));
}

function isAllowed(command: string, option: string): boolean {
    if (OPTIONS[command].includes(option)) return true;
    if (command !== 'log') return false;
    return (
        COUNT_OPTION.test(option) ||
        LOG_OPTIONS_WITH_VALUE.some((name) => option.startsWith(name) && option.length > name.length)
    );
}

function allowedOptions(command: string): string[] {
    const withValue = command === 'log' ? LOG_OPTIONS_WITH_VALUE : [];
    return [...OPTIONS[command], ...withValue.map((name) => `${name}<value>`)];
}

const joinWithAnd = (words: string[]) => `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
