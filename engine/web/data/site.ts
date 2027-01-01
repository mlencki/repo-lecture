// A course as a site: the same page beside files that stand for the answers of the server. It is only for watching:
// nobody there writes, asks or plans. What the viewer watched is kept in their own browser.
import { readStored, store } from './browser-storage.ts';

/** This page is the site of one course: engine/server/site/write.ts marks its document. */
export const SITE = 'site' in document.documentElement.dataset;

// Sites of several courses may share an origin, each in a folder of its own.
const KEY = `watched ${location.pathname}`;

export const watchedHere = (): Record<string, string> => JSON.parse(readStored(KEY) ?? '{}');

export function setWatchedHere(lesson: string, watched: boolean): void {
    const { [lesson]: _before, ...others } = watchedHere();
    store(KEY, JSON.stringify(watched ? { ...others, [lesson]: new Date().toISOString() } : others));
}

/** The file that stands for an address of the server. */
export const fileOf = (path: string) =>
    path === '/api/state' ? 'course.json' : path.replace(/^\/api\/(lessons\/[^/]+\/film)\b.*$/, '$1.json');
