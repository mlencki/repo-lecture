import { lstatSync } from 'node:fs';
import { join } from 'node:path';
import { isCode } from '../../../shared/languages.ts';
import type { Film } from '../../../shared/lesson/film.ts';
import { gitOutput } from '../../target/git.ts';
import { listRecentCommits } from '../../target/recent-commits.ts';
import { listTargetFiles } from '../../target/tracked-files.ts';

type TileMap = NonNullable<Film['maps']>[string];

const ENOUGH_TILES = 110;
const MOST_GROUPS = 14;
const MOST_PARTS_OF_A_FOLDER = 14;

type Folder = { path: string; size: number; files: string[]; inside: Map<string, Folder> };
type Group = { path: string; tiles: Folder[] };
type CodeFile = { file: string; size: number };

export function listCodeFiles(target: string, folder: string): CodeFile[] {
    return listTargetFiles(target).flatMap((file) => {
        if ((folder && !file.startsWith(`${folder}/`)) || !isCode(file)) return [];
        // A link is not followed: what it leads to is counted where it lies.
        const stats = lstatSync(join(target, file), { throwIfNoEntry: false });
        return stats?.isFile() && stats.size ? [{ file, size: stats.size }] : [];
    });
}

export function measureCodeTiles(target: string, folder = ''): TileMap {
    const code = listCodeFiles(target, folder);
    const groups = divideIntoTiles(buildTree(folder, code));
    const { commits, changes } = countChanges(target, groups);
    // One commit made all of the code: it says nothing about what changes often.
    const hasHistory = commits > 1;
    return {
        files: code.length,
        commits: hasHistory ? commits : undefined,
        groups: groups.map(({ path, tiles }) => ({
            path,
            tiles: tiles.map((tile) => ({
                path: tile.path,
                size: tile.size,
                changes: hasHistory ? (changes.get(tile.path) ?? 0) : undefined,
            })),
        })),
    };
}

const createFolder = (path: string): Folder => ({ path, size: 0, files: [], inside: new Map() });

function buildTree(folder: string, code: CodeFile[]): Folder {
    const root = createFolder(folder);
    for (const { file, size } of code) {
        let place = root;
        addFile(place, file, size);
        for (const name of file.slice(folder ? folder.length + 1 : 0).split('/')) {
            const next = place.inside.get(name) ?? createFolder(place.path ? `${place.path}/${name}` : name);
            place.inside.set(name, next);
            place = next;
            addFile(place, file, size);
        }
    }
    return root;
}

function addFile(folder: Folder, file: string, size: number): void {
    folder.size += size;
    folder.files.push(file);
}

function divideIntoTiles(root: Folder): Group[] {
    const groups = splitFolder(root, MOST_GROUPS).map((part) => ({ path: part.path, tiles: [part] }));
    let count = groups.length;
    while (count < ENOUGH_TILES) {
        const largest = findLargestFolder(groups);
        if (!largest) break;
        const parts = splitFolder(largest.tile, MOST_PARTS_OF_A_FOLDER);
        largest.tiles.splice(largest.tiles.indexOf(largest.tile), 1, ...parts);
        count += parts.length - 1;
    }
    return groups;
}

function findLargestFolder(groups: Group[]): { tile: Folder; tiles: Folder[] } | undefined {
    return groups
        .flatMap(({ tiles }) => tiles.filter(({ inside }) => inside.size).map((tile) => ({ tile, tiles })))
        .sort((a, b) => b.tile.size - a.tile.size)[0];
}

function splitFolder({ path, inside }: Folder, most: number): Folder[] {
    const parts = [...inside.values()].sort((a, b) => b.size - a.size || (a.path < b.path ? -1 : 1));
    if (parts.length <= most) return parts;
    const rest = parts.slice(most - 1);
    const leftOver: Folder = {
        path: path ? `${path}/…` : '…',
        size: rest.reduce((sum, part) => sum + part.size, 0),
        files: rest.flatMap(({ files }) => files),
        inside: new Map(),
    };
    return [...parts.slice(0, most - 1), leftOver];
}

/** A commit counts once for a tile, however many of its files it touched. */
function countChanges(target: string, groups: Group[]): { commits: number; changes: Map<string, number> } {
    const tileOf = new Map<string, string>();
    for (const { path, files } of groups.flatMap(({ tiles }) => tiles)) {
        for (const file of files) tileOf.set(file, path);
    }
    const commits = listRecentCommits((...args) => gitOutput(target, ...args)) ?? [];
    const changes = new Map<string, number>();
    for (const { files } of commits) {
        const touched = new Set(files.flatMap((file) => tileOf.get(file) ?? []));
        for (const path of touched) changes.set(path, (changes.get(path) ?? 0) + 1);
    }
    return { commits: commits.length, changes };
}
