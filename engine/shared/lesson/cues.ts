// No time is known for a single word: how far into the text it stands is taken for how far into the voice it is
// spoken.
import { placesOf } from '../../scenes/parts/cues.ts';
import { hooksOf, type Scene } from '../../scenes/schemas.ts';

/** `cues` are shares of the voice. */
export function resolveCues(scene: Scene, say: string): { cues?: number[]; problem?: string } {
    const things = hooksOf(scene).listed?.(scene) ?? [];
    const words = things.flatMap((thing) => thing.said ?? []);
    if (!words.length) return {};
    if (words.length < things.length) return { problem: 'give "said" to every one of them or to none' };
    if ('at' in scene && scene.at !== undefined) return { problem: 'give "at" or "said", not both' };
    const places = placesOf(say, words);
    const missing = places.indexOf(-1);
    if (missing >= 0) return { problem: `"${words[missing]}" is not in what is said, after the words before it` };
    return { cues: places.map((place) => place / say.length) };
}
