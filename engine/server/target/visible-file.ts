// None outside the target, no secrets file, and with git only what git tracks.

import { existsSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { reasonOf } from '../../shared/refused.ts';
import { createCache, fileFingerprint } from '../files/cache.ts';
import { hasGitFolder } from './git-folder.ts';
import { isSecret } from './secret-files.ts';
import { listTargetFiles } from './tracked-files.ts';

const isWithin = (folder: string, path: string) => path === folder || path.startsWith(folder + sep);

const pathInTarget = (root: string, path: string) => relative(root, path).split(sep).join('/');

/** False for what the system refuses to look at too, such as a link that leads to itself. */
function isReachableFolder(path: string): boolean {
    try {
        return statSync(path).isDirectory();
    } catch {
        return false;
    }
}

export type ResolvedFile = { path: string; refused?: undefined } | { path?: undefined; refused: string };

type LookupOptions = {
    /** The target itself is one of its folders. */
    allowFolders?: boolean;
    /** The real path of the target, links followed; whoever asks about many files works it out once. */
    root?: string;
};

/** Follows a link and judges it by both names. Opens nothing. */
export function resolveTargetFile(
    target: string,
    file: string,
    { allowFolders = false, root = realpathSync(target) }: LookupOptions = {},
): ResolvedFile {
    const secret = { refused: `${file} is a secrets file and is never shown` };
    const outside = { refused: `${file} is outside the target` };
    const path = resolve(target, file);
    if (!isWithin(resolve(target), path)) return outside;
    // The system refuses to look for such a name.
    if (file.includes('\0')) return { refused: `${file} is not in the target` };
    // A folder with a secret's name may hold code: it is not opened here, and what lies in it is judged file by
    // file.
    const isFolder = allowFolders && isReachableFolder(path);
    if (isSecret(file) && !isFolder) return secret;
    if (!existsSync(path)) return { refused: `${file} is not in the target` };
    const real = realpathSync(path);
    if (!isWithin(root, real)) return outside;
    const name = pathInTarget(root, real);
    if (isSecret(name) && !isFolder) return secret;
    // What git keeps there is not the target's code: its settings may hold a token, its objects what was removed.
    if (/(^|\/)\.git(\/|$)/.test(name)) return { refused: `${file} is in the folder git keeps for itself` };
    return allowFolders || statSync(real).isFile() ? { path: real } : { refused: `${file} is not a file` };
}

const trackedPathsCache = createCache<Set<string>>();

/** Empty when it cannot be told: the list of a worktree or a submodule lies outside the target. */
export const trackedListFingerprint = (target: string): string =>
    hasGitFolder(target) ? fileFingerprint(join(target, '.git', 'index')) : 'no git';

/** With the folders they lie in; null without git, where the disk says. */
function trackedPaths(target: string): Set<string> | null {
    if (!hasGitFolder(target)) return null;
    return trackedPathsCache(target, trackedListFingerprint(target), () => {
        const names = new Set<string>();
        for (const file of listTargetFiles(target)) {
            names.add(file);
            for (let cut = file.lastIndexOf('/'); cut > 0; cut = file.lastIndexOf('/', cut - 1)) {
                names.add(file.slice(0, cut));
            }
        }
        return names;
    });
}

/**
 * With git only what git tracks: what it ignores is on the disk too, and is not the target's to show. A link counts
 * by its own name and by that of what it leads to, or a tracked link would show what is not tracked.
 */
export function resolveVisibleFile(
    target: string,
    file: string,
    { allowFolders = false, root = realpathSync(target) }: LookupOptions = {},
): ResolvedFile {
    const found = resolveTargetFile(target, file, { allowFolders, root });
    if (found.refused !== undefined) return found;
    try {
        const tracked = trackedPaths(target);
        const names = [pathInTarget(resolve(target), resolve(target, file)), pathInTarget(root, found.path)];
        if (!tracked || names.every((name) => name === '' || tracked.has(name))) return found;
        return { refused: `${file} is not tracked by git, and only what git tracks is shown` };
    } catch (error) {
        return { refused: reasonOf(error) };
    }
}
