import type { Lesson } from '../../../shared/lesson/schema.ts';

// A sketch is for what no other kind can show.
const MOST_SKETCHES = 2;

const MONOTONOUS = { fromScenes: 5, share: 0.7 };
const ONLY_CODE_FROM_SCENES = 4;

export function findTooManySketches({ segments }: Lesson): string[] {
    const titles = new Set(segments.flatMap(({ scene }) => (scene?.type === 'sketch' ? [scene.title] : [])));
    if (titles.size <= MOST_SKETCHES) return [];
    return [
        `${titles.size} different sketches: a lesson has at most ${MOST_SKETCHES}; show the rest with another kind`,
    ];
}

export function findMonotony({ segments }: Lesson): string[] {
    const kinds = segments.flatMap(({ scene }) => scene?.type ?? []);
    if (kinds.length >= ONLY_CODE_FROM_SCENES && kinds.every((kind) => kind === 'code' || kind === 'annotate'))
        return ['the lesson is only code: a picture of what the code does would help'];
    if (kinds.length < MONOTONOUS.fromScenes) return [];
    const [kind, count] = findMostFrequent(kinds);
    if (count / kinds.length <= MONOTONOUS.share) return [];
    return [`${count} of ${kinds.length} scenes are ${kind}: another kind of picture would help`];
}

function findMostFrequent(kinds: string[]): [kind: string, count: number] {
    const counts = new Map<string, number>();
    for (const kind of kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0];
}
