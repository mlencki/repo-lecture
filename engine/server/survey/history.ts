import { isShallow, listRecentCommits, MOST_COMMITS } from '../target/recent-commits.ts';
import type { Target } from './open-target.ts';

/** A commit of more files than this says nothing about which of them belong together. */
const MOST_FILES_TOGETHER = 30;
const LEAST_TIMES_TOGETHER = 3;
const MOST_PAIRS = 300;

/** `files`: those the target still has. */
type Commit = { day: string; author: string; files: string[]; filesChanged: number };
type FileHistory = {
    source: { file: string };
    commits: number;
    first?: string;
    last: string;
    authors: number;
    among?: string;
};
type Pair = { source: { file: string }; with: string; times: number };

export function readHistory(target: Pick<Target, 'files' | 'git'>): { files: FileHistory[]; together: Pair[] } | null {
    if (target.git('rev-parse', 'HEAD') === null) return null;
    const recent = listRecentCommits(target.git);
    // Empty facts would say that nothing ever changed.
    if (recent === null) throw new Error('git could not read the history of the target');
    const present = new Set(target.files);
    const commits = recent.map(({ files, ...commit }) => ({
        ...commit,
        files: files.filter((file) => present.has(file)),
        filesChanged: files.length,
    }));
    const isWhole = commits.length < MOST_COMMITS && !isShallow(target.git);
    return { files: fileHistories(commits, isWhole), together: changedTogether(commits) };
}

function fileHistories(commits: Commit[], isWhole: boolean): FileHistory[] {
    const changes = commits.flatMap(({ day, author, files }) => files.map((file) => ({ file, day, author })));
    return [...Map.groupBy(changes, ({ file }) => file)]
        .map(([file, ofFile]) => {
            // Commits are not always applied in the order of their days.
            const days = ofFile.map(({ day }) => day).sort();
            return {
                source: { file },
                commits: ofFile.length,
                first: isWhole ? days[0] : undefined,
                last: days[days.length - 1],
                // Who wrote what is not about the code: only the number of people is kept.
                authors: new Set(ofFile.map(({ author }) => author)).size,
                among: isWhole ? undefined : `the newest ${commits.length} commits`,
            };
        })
        .sort((a, b) => b.commits - a.commits);
}

function changedTogether(commits: Commit[]): Pair[] {
    const times = new Map<string, number>();
    for (const { files } of commits.filter(({ filesChanged }) => filesChanged <= MOST_FILES_TOGETHER)) {
        for (const [index, file] of files.entries()) {
            for (const other of files.slice(index + 1)) {
                const pair = `${file}\n${other}`;
                times.set(pair, (times.get(pair) ?? 0) + 1);
            }
        }
    }
    return [...times]
        .filter(([, count]) => count >= LEAST_TIMES_TOGETHER)
        .sort((a, b) => b[1] - a[1])
        .slice(0, MOST_PAIRS)
        .map(([pair, count]) => {
            const [file, other] = pair.split('\n');
            return { source: { file }, with: other, times: count };
        });
}
