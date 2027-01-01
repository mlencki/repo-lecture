import { outside } from '../../../scenes/code/layout.ts';
import type { Evidence } from '../../../shared/lesson/schema.ts';
import type { CheckResult } from '../../check-result.ts';
import { resolveEvidence } from '../evidence.ts';
import { type RuleInput, segmentName } from './rule.ts';
import type { TargetReader } from './target-reader.ts';

export function checkEvidence({ lesson, target, isEvidenceAdvised }: RuleInput): CheckResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const resolved = resolveEvidence(lesson);
    for (const [index, { scene, evidence = [] }] of lesson.segments.entries()) {
        // A segment that keeps a picture is covered by the one that brought it, unless that one is general.
        const speaksForItself = scene || resolved[index - 1] === 'general';
        if (resolved[index] === null && speaksForItself)
            (isEvidenceAdvised ? warnings : errors).push(
                `${segmentName(index)}: says something about the target without evidence: give "evidence", or "general": true when it is not about the target`,
            );
        const problems = evidence.flatMap((each) => findEvidenceProblem(each, target) ?? []);
        errors.push(...problems.map((problem) => `${segmentName(index)}: evidence: ${problem}`));
    }
    return { errors, warnings };
}

function findEvidenceProblem(evidence: Evidence, target: TargetReader): string | null {
    if ('commit' in evidence)
        return target.hasCommit(evidence.commit) ? null : `the target has no commit ${evidence.commit}`;
    const lines = target.linesOf(evidence.file);
    return typeof lines === 'string' ? lines : outside(evidence.lines, evidence.file, lines.length);
}
