import type { DocumentOf } from './documents.ts';

export type CodeMap = DocumentOf<'map'>;
type MapModule = CodeMap['modules'][number];

/** Without ./ before it or / after it; empty for the whole target. */
const normalizePath = (path: string) =>
    path
        .replace(/^(\.\/)+/, '')
        .replace(/\/+$/, '')
        .replace(/^\.$/, '');

export function moduleOf(map: CodeMap, file: string): MapModule | undefined {
    const isIn = (path: string) => path === '' || file === path || file.startsWith(`${path}/`);
    let longest = -1;
    let found: MapModule | undefined;
    for (const module of map.modules) {
        for (const path of module.paths.map(normalizePath)) {
            if (path.length > longest && isIn(path)) {
                longest = path.length;
                found = module;
            }
        }
    }
    return found;
}
