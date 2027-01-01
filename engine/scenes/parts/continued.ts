import { hooksOf, type Scene } from '../schemas.ts';
import { sameBut } from './before.ts';

/**
 * The scene before this one when this one is it, moved on: it then stays on the stage. A kind may have a rule of its
 * own.
 */
export function continued<One extends Scene>(now: One, before: Scene | undefined): One | undefined {
    if (now.type !== before?.type) return undefined;
    const same = before as One;
    const { continues } = hooksOf(now);
    const goesOn = continues
        ? continues(now, same)
        : sameBut<Record<string, unknown>>(now, same, 'at', 'mark', 'shown') !== undefined;
    return goesOn ? same : undefined;
}
