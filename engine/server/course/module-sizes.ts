import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { type CodeMap, moduleOf } from '../../shared/course/modules.ts';
import { createCache, fileFingerprint } from '../files/cache.ts';
import type { Course } from './course.ts';

const Tree = z.object({
    files: z.array(
        z.object({
            source: z.object({ file: z.string() }),
            language: z.string().nullable(),
            lines: z.number().nullable(),
        }),
    ),
});
type FileSize = { file: string; lines: number };

const treeFile = (course: Course) => join(course.factsDir, 'tree.json');
const readTree = (file: string) => Tree.parse(JSON.parse(readFileSync(file, 'utf8')));

const moduleSizesCache = createCache<Record<string, number>>();

function readFileSizes(file: string): FileSize[] {
    try {
        return readTree(file).files.flatMap(({ source, language, lines }) =>
            language && lines ? [{ file: source.file, lines }] : [],
        );
    } catch {
        return [];
    }
}

export function measureModules(course: Course, map?: CodeMap | null): Record<string, number> {
    const tree = treeFile(course);
    const fingerprint = fileFingerprint(tree);
    if (!map || !fingerprint) return {};
    // The page asks again and again, and a large target has tens of thousands of files.
    const paths = JSON.stringify(map.modules.map((module) => [module.id, module.paths]));
    return moduleSizesCache(tree, `${fingerprint} ${paths}`, () => {
        const sizes: Record<string, number> = {};
        for (const { file, lines } of readFileSizes(tree)) {
            const id = moduleOf(map, file)?.id;
            if (id) sizes[id] = (sizes[id] ?? 0) + lines;
        }
        return sizes;
    });
}

export function findSurveyProblem(course: Course): string | undefined {
    if (!existsSync(treeFile(course))) return undefined;
    try {
        readTree(treeFile(course));
    } catch {
        return 'facts/tree.json cannot be read: lecture survey writes it anew';
    }
}
