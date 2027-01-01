import { accessSync, constants } from 'node:fs';
import type { CodeMap } from '../../shared/course/modules.ts';
import { type CheckResult, mergeResults } from '../check-result.ts';
import { collectTexts, findSecret } from '../target/secrets.ts';
import { checkFiles } from './check/files.ts';
import { checkPlan, findBudgetProblems } from './check/plan.ts';
import { findMapProblems } from './check/sources.ts';
import type { Course } from './course.ts';
import { readDocuments } from './documents.ts';
import { readModuleMaps } from './module-maps.ts';
import { findSurveyProblem } from './module-sizes.ts';

export function checkCourse(course: Course): CheckResult {
    const { documents, errors: unreadable, madeByNewerTool } = readDocuments(course);
    const { course: settings, map, programme: plan, profile } = documents;
    const moduleMaps = readModuleMaps(course, map);
    const maps = nameMaps(map, moduleMaps.maps);
    return mergeResults([
        { errors: [...unreadable, ...madeByNewerTool] },
        { errors: [findSurveyProblem(course), moduleMaps.folderProblem].filter((problem) => problem !== undefined) },
        { errors: moduleMaps.problems },
        {
            errors: findSecretsIn({
                ...maps,
                'programme.json': plan,
                'course.json': settings,
                'profile.json': profile,
            }),
        },
        ...Object.entries(maps).map(([file, each]) => inFile(file, { errors: findMapProblems(course.target, each) })),
        plan ? inFile('programme.json', checkPlan(course.target, plan)) : {},
        checkFiles(course, plan),
        { warnings: findMountProblems(course.target) },
        plan ? inFile('programme.json', { warnings: findBudgetProblems(plan) }) : {},
    ]);
}

const nameMaps = (map: CodeMap | null | undefined, moduleMaps: Record<string, CodeMap>): Record<string, CodeMap> => ({
    ...(map ? { 'map.json': map } : {}),
    ...Object.fromEntries(Object.entries(moduleMaps).map(([id, each]) => [`map/${id}.json`, each])),
});

function findSecretsIn(files: Record<string, unknown>): string[] {
    return Object.entries(files).flatMap(([file, content]) => {
        const secret = findSecret(collectTexts(content).join('\n'));
        return secret ? [`${file}: a text in it looks like a secret (${secret})`] : [];
    });
}

const inFile = (file: string, { errors = [], warnings = [] }: Partial<CheckResult>): CheckResult => ({
    errors: errors.map((error) => `${file}: ${error}`),
    warnings: warnings.map((warning) => `${file}: ${warning}`),
});

/** Only the `:ro` of a mount written by hand keeps other programs in the container from writing into the target. */
function findMountProblems(target: string): string[] {
    try {
        accessSync(target, constants.W_OK);
    } catch {
        return [];
    }
    return ['the target can be written from the container: mount it with :ro in compose.override.yaml'];
}
