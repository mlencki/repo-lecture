import { type Dirent, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { askGit } from './git.ts';
import { hasGitFolder } from './git-folder.ts';
import { isSecret } from './secret-files.ts';

// Only for a target without git: with git, what it tracks is shown, `vendor` too.
const FOLDERS_WITHOUT_SOURCE = new Set([
    '.git',
    'node_modules',
    'vendor',
    'target',
    'dist',
    'build',
    '.venv',
    '__pycache__',
]);

/** A link is not followed: it may lead out of the target, or back into it. */
function walkFolder(root: string, under = ''): string[] {
    let entries: Dirent[];
    try {
        entries = readdirSync(join(root, under), { withFileTypes: true });
    } catch {
        // It may not be listed: the others are still the target.
        return [];
    }
    return entries.flatMap((entry) => {
        const path = under ? `${under}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return FOLDERS_WITHOUT_SOURCE.has(entry.name) ? [] : walkFolder(root, path);
        return entry.isFile() ? [path] : [];
    });
}

/** What git tracks, or without git what is on the disk; no secrets files. */
export function listTargetFiles(target: string): string[] {
    // -z keeps the names as they are written.
    const listed = askGit(target, ['ls-files', '-z']);
    // When git fails, the disk does not take its place: it also holds what git ignores, which is not the target's
    // to show.
    if (listed.printed === undefined && hasGitFolder(target))
        throw new Error(`git cannot list the files of the target: ${listed.failed}`);
    const files = listed.printed === undefined ? walkFolder(target).sort() : listed.printed.split('\0').filter(Boolean);
    return files.filter((file) => !isSecret(file));
}
