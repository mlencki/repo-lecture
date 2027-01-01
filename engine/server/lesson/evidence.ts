import { excerptsOf, hooksOf } from '../../scenes/schemas.ts';
import type { Evidence, Lesson, Segment } from '../../shared/lesson/schema.ts';

/** 'measured': the tool took what is shown from the target itself. 'general': marked as not about the target. */
export type SegmentEvidence = Evidence[] | 'measured' | 'general' | null;

export function resolveEvidence(lesson: Lesson): SegmentEvidence[] {
    const resolved: SegmentEvidence[] = [];
    for (const segment of lesson.segments) resolved.push(resolveSegmentEvidence(segment, resolved.at(-1)));
    return resolved;
}

function resolveSegmentEvidence(
    { scene, evidence = [], general }: Segment,
    before: SegmentEvidence = null,
): SegmentEvidence {
    const shown: Evidence[] = (scene ? excerptsOf(scene) : [])
        .filter(({ extra }) => !extra)
        .map(({ file, lines }) => ({ file, lines, level: 'read' }));
    const own = [...shown, ...evidence];
    if (own.length) return own;
    if (scene && hooksOf(scene).measured?.(scene)) return 'measured';
    if (general) return 'general';
    // "general" is about its own sentence only.
    return scene || before === 'general' ? null : before;
}
