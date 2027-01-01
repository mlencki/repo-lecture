type AskGit = (...args: string[]) => string | null;
type Commit = { day: string; author: string; files: string[] };

/** The newest commits show what is alive, and a long history is not read whole. */
export const MOST_COMMITS = 3000;

/** With the names of the files each one changed; null when git could not say. */
export function listRecentCommits(git: AskGit): Commit[] | null {
    const log = git('log', `-n${MOST_COMMITS}`, '--no-merges', '--name-only', '--format=%x01%as%x09%aE');
    if (log === null) return null;
    return log
        .split('\x01')
        .slice(1)
        .map((entry) => {
            const [head, ...files] = entry.split('\n').filter(Boolean);
            const [day, author] = head.split('\t');
            return { day, author, files };
        });
}

export const isShallow = (git: AskGit): boolean => git('rev-parse', '--is-shallow-repository')?.trim() === 'true';
