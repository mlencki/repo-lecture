// A module of a large target may have a map of its own, `map/<id of the module>.json`, in the shape of map.json.
import { join } from 'node:path';
import { TargetMap } from '../../shared/course/documents.ts';
import type { CodeMap } from '../../shared/course/modules.ts';
import { MadeByNewerTool, Refused } from '../../shared/refused.ts';
import { toCurrentFormat } from '../../shared/stored.ts';
import { fileNamesIn, readFolder, readJson } from '../files/read.ts';
import { parseOrRefuse } from '../parse.ts';
import type { Course } from './course.ts';

type ModuleMaps = {
    maps: Record<string, CodeMap>;
    problems: string[];
    folderProblem?: string;
    isNewer: boolean;
};

export function readModuleMaps(course: Course, map?: CodeMap | null): ModuleMaps {
    const { items: files, problem: folderProblem } = readFolder('map', () =>
        fileNamesIn(join(course.dir, 'map'), '.json'),
    );
    const maps: Record<string, CodeMap> = {};
    const problems: string[] = [];
    let isNewer = false;
    for (const file of files) {
        const id = file.slice(0, -'.json'.length);
        try {
            maps[id] = readModuleMap(course, id, map);
        } catch (error) {
            isNewer ||= error instanceof MadeByNewerTool;
            problems.push((error as Error).message);
        }
    }
    return { maps, problems, folderProblem, isNewer };
}

function readModuleMap(course: Course, id: string, map?: CodeMap | null): CodeMap {
    const name = `map/${id}.json`;
    if (!map?.modules.some((module) => module.id === id)) throw new Refused(`${name}: map.json has no module ${id}`);
    const stored = toCurrentFormat('map', readJson(join(course.dir, name), name), `${name}: `);
    return parseOrRefuse(TargetMap, stored, `${name}: `);
}
