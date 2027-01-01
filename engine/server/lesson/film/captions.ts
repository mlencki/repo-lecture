import type { FilmSegment } from '../../../shared/lesson/film.ts';

const LONGEST_CAPTION = 100;

/** A caption has the share of the spoken time that it has of the characters. */
export function splitCaptions(text: string): FilmSegment['captions'] {
    const pieces = splitWhereSpeechRests(text);
    const total = pieces.reduce((sum, piece) => sum + piece.length, 0);
    let seen = 0;
    return pieces.map((piece, index) => {
        const from = seen / total;
        seen += piece.length;
        const isLast = index === pieces.length - 1;
        return { text: piece, from, to: isLast ? 1 : seen / total };
    });
}

type Split = { pieces: string[]; cost: number };

/** Of all ways to split a text into captions, the one whose ends cost least, worked out from the last word back. */
function splitWhereSpeechRests(text: string): string[] {
    const words = text.trim().split(/\s+/);
    const costs = costsOfEnds(words);
    const best: Split[] = [];
    best[words.length] = { pieces: [], cost: 0 };
    for (let from = words.length - 1; from >= 0; from--) {
        const splits: Split[] = [];
        for (let to = from + 1; to <= words.length; to++) {
            const piece = words.slice(from, to).join(' ');
            // A word that is longer than a caption stands alone.
            if (piece.length > LONGEST_CAPTION && to > from + 1) break;
            const cost = costs[to - 1] + costOfLength(piece, to - from) + best[to].cost;
            splits.push({ pieces: [piece, ...best[to].pieces], cost });
        }
        best[from] = splits.reduce((least, split) => (split.cost < least.cost ? split : least));
    }
    return best[0].pieces;
}

/** Ending within a clause costs more than one caption more, and leaving one or two words alone costs most. */
const COST = { caption: 1, clause: 2, word: 6, fewWords: 10 };

/** The segmenter ends no sentence before a small letter, but a name can begin with one. */
const endsBeforeSmallLetter = (word: string, next: string): boolean =>
    /^\p{Ll}/u.test(next) && /[^.]\.["')]*$/.test(word) && !/^\W*(\w\.\w|etc|vs|cf|approx|incl)\./i.test(word);

function costsOfEnds(words: string[]): number[] {
    const sentences = new Intl.Segmenter('en', { granularity: 'sentence' }).segment(words.join(' '));
    const starts = new Set([...sentences].map(({ index }) => index));
    let next = 0;
    return words.map((word, index) => {
        next += word.length + 1;
        if (index === words.length - 1 || starts.has(next) || endsBeforeSmallLetter(word, words[index + 1])) return 0;
        return /[,;:\u2013\u2014]$/.test(word) ? COST.clause : COST.word;
    });
}

/** Of two splits that end equally well, the one with captions of more even length costs less. */
const costOfLength = (piece: string, words: number): number =>
    COST.caption + (words < 3 ? COST.fewWords : 0) + (1 - piece.length / LONGEST_CAPTION) ** 2;
