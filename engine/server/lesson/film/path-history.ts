import { daysSince1970 } from '../../../shared/lesson/days.ts';
import type { Film } from '../../../shared/lesson/film.ts';
import { gitOutput } from '../../target/git.ts';
import { isShallow } from '../../target/recent-commits.ts';

type History = NonNullable<Film['histories']>[string];
type Commit = { hash: string; day: string };

const USUAL_DAYS_IN_A_BAR = 30;
const FEWEST_BARS = 12;
const MOST_BARS = 60;

export function listCommits(target: string, path: string): Commit[] | null {
    const log = gitOutput(target, 'log', '--format=%H%x09%as', '--', `:(literal)${path}`) ?? '';
    const commits = log
        .split('\n')
        .filter(Boolean)
        .map((line) => {
            const [hash, day] = line.split('\t');
            return { hash, day };
        });
    return commits.length ? commits : null;
}

export function measureHistory(target: string, path: string): History | null {
    const commits = listCommits(target, path);
    if (!commits) return null;
    const days = commits.map(({ day }) => day).sort();
    const [from, to] = [days[0], days.at(-1) as string];
    const span = daysSince1970(to) - daysSince1970(from) + 1;
    const bars = Math.min(MOST_BARS, Math.max(FEWEST_BARS, Math.ceil(span / USUAL_DAYS_IN_A_BAR)));
    const counts = Array.from({ length: bars }, () => 0);
    for (const day of days) counts[Math.floor(((daysSince1970(day) - daysSince1970(from)) / span) * bars)]++;
    return { from, to, counts, whole: !isShallow((...args) => gitOutput(target, ...args)) };
}
