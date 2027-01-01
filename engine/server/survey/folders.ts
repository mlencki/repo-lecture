import { dirname } from 'node:path/posix';

export function summarizeFolders(files: string[], most: number): string[] {
    const folders = files.map((file) => dirname(file).split('/'));
    let depth = folders.reduce((deepest, folder) => Math.max(deepest, folder.length), 1);
    let counts = countFolders(folders, depth);
    while (counts.length > most && depth > 1) counts = countFolders(folders, --depth);
    const listed = counts.length > most ? counts.slice(0, most - 1) : counts;
    const lines = listed.map(([folder, count]) => `${folder}/  ${count} ${count === 1 ? 'file' : 'files'}`);
    return listed.length < counts.length ? [...lines, `… and ${counts.length - listed.length} more folders`] : lines;
}

export function shortenPaths(files: string[], most: number): string[] {
    if (files.length <= most) return files;
    const atTop = files.filter((file) => !file.includes('/'));
    if (atTop.length >= most) return summarizeFolders(files, most);
    const below = files.filter((file) => file.includes('/'));
    return [...atTop, ...summarizeFolders(below, most - atTop.length)];
}

function countFolders(folders: string[][], depth: number): [string, number][] {
    const counts = new Map<string, number>();
    for (const folder of folders) {
        const path = folder.slice(0, depth).join('/');
        counts.set(path, (counts.get(path) ?? 0) + 1);
    }
    return [...counts];
}
