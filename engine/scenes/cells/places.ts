import { between } from '../parts/motion.ts';

type Moving = {
    left: number;
    /** The width of a place. */
    wide: number;
    places: number;
    first: number;
    /** The first place in the scene before. */
    oldFirst: number;
    /** How far the places have moved, and then how far what is said about them has changed (0 to 1). */
    move: number;
    settled: number;
};

/** Where the left edge of a place is on the stage while the window over the places moves on. */
export function placing({ left, wide, places, first, oldFirst, move, settled }: Moving) {
    const x = (place: number, from = first) => left + (place - from) * wide;
    const moved = (place: number, old = place) => between(x(old, oldFirst), x(place), move);
    return {
        x,
        /** A place on its way, or what goes from an old place to another. */
        moved,
        /** A line keeps to its old place while the window moves, or to the edge it leaves by, and then goes to the new. */
        lineAfter(place: number, old = place) {
            const seen = Math.min(first + places, Math.max(first, old + 1));
            return between(between(x(old + 1, oldFirst), x(seen), move), x(place + 1), settled);
        },
        /** Whether groups are still those of the scene before: they do not outlast the places they stand over. */
        hasOldGroups: (first === oldFirst ? settled : move) < 0.5,
    };
}
