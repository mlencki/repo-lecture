import { outside, stageLines } from '../../../scenes/code/layout.ts';
import type { Source } from '../../../shared/course/documents.ts';
import type { CodeMap } from '../../../shared/course/modules.ts';
import { readTargetText } from '../../target/read-file.ts';
import { resolveVisibleFile } from '../../target/visible-file.ts';

export function findMapProblems(target: string, { modules, entries, risks, flows }: CodeMap): string[] {
    return [
        ...modules.flatMap(({ paths }, index) => findPathProblems(target, `modules.${index}.paths`, paths)),
        ...entries.flatMap(({ source }, index) => findSourceProblems(target, `entries.${index}`, source)),
        ...risks.flatMap(({ source }, index) => findSourceProblems(target, `risks.${index}`, source)),
        ...flows.flatMap(({ steps }, index) =>
            steps.flatMap(({ source }, step) => findSourceProblems(target, `flows.${index}.steps.${step}`, source)),
        ),
    ];
}

function findPathProblems(target: string, place: string, paths: string[]): string[] {
    return paths.flatMap((path, index) => {
        const { refused } = resolveVisibleFile(target, path, { allowFolders: true });
        return refused ? [`${place}.${index}: ${refused}`] : [];
    });
}

export function findSourceProblems(target: string, place: string, source: Source): string[] {
    const problem = findSourceProblem(target, source);
    return problem ? [`${place}: ${problem}`] : [];
}

function findSourceProblem(target: string, { file, lines }: Source): string | null | undefined {
    if (!lines) return resolveVisibleFile(target, file).refused;
    const { text, refused } = readTargetText(target, file);
    return text === undefined ? refused : outside(lines, file, stageLines(text).length);
}
