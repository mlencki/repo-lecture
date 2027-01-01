import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'zod';
import { Refused, reasonOf } from '../../shared/refused.ts';

export function readJson(file: string, name: string): unknown {
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
        if (error instanceof SyntaxError) throw new Refused(`${name} is not JSON: ${reasonOf(error)}`);
        throw new Error(`${name} cannot be read: ${reasonOf(error)}`);
    }
}

export function versionNumbersIn(dir: string, ending = ''): number[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .filter((name) => name.endsWith(ending))
        .map((name) => name.slice(0, name.length - ending.length))
        .filter((name) => /^[1-9]\d*$/.test(name))
        .map(Number)
        .sort((a, b) => a - b);
}

/** None when the folder is not there. */
export function fileNamesIn(dir: string, ending: string): string[] {
    try {
        return readdirSync(dir)
            .filter((name) => name.endsWith(ending))
            .sort();
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
        throw error;
    }
}

/** A missing folder holds none; a file in its place throws. */
export function readJsonFolder<Shape>(
    dir: string,
    schema: z.ZodType<Shape>,
): { items: (Shape & { id: string })[]; broken: string[] } {
    const items: (Shape & { id: string })[] = [];
    const broken: string[] = [];
    for (const name of fileNamesIn(dir, '.json')) {
        try {
            const content = schema.parse(JSON.parse(readFileSync(join(dir, name), 'utf8')));
            items.push({ ...content, id: name.slice(0, -'.json'.length) });
        } catch (error) {
            // Moved to another folder since it was listed.
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') broken.push(name);
        }
    }
    return { items, broken };
}

export function readFolder<Item>(name: string, read: () => Item[]): { items: Item[]; problem?: string } {
    try {
        return { items: read() };
    } catch {
        return { items: [], problem: `${name} in the course cannot be read: it should be a folder` };
    }
}
