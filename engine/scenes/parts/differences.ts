// Own code: no library this project has compares two lists, and a dependency for these few lines is not worth it.

/** For each piece of the first list whether it stands in the second too, in the same order: the longest such run of pieces. */
export function findCommonPieces(one: string[], other: string[]): boolean[] {
    const most = Array.from({ length: one.length + 1 }, () => new Array<number>(other.length + 1).fill(0));
    for (let a = one.length - 1; a >= 0; a--)
        for (let b = other.length - 1; b >= 0; b--)
            most[a][b] = one[a] === other[b] ? most[a + 1][b + 1] + 1 : Math.max(most[a + 1][b], most[a][b + 1]);
    const stays = one.map(() => false);
    for (let a = 0, b = 0; a < one.length && b < other.length; ) {
        if (one[a] === other[b]) {
            stays[a] = true;
            a++;
            b++;
        } else if (most[a + 1][b] >= most[a][b + 1]) a++;
        else b++;
    }
    return stays;
}

const wordsOf = (line: string): string[] => line.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu) ?? [];

/**
 * For copies of a line, whether each character differs. A word differs where one copy has another; in lines with
 * other numbers of words, one that any of the others lacks.
 */
export function markDifferences(lines: string[]): boolean[][] {
    const words = lines.map(wordsOf);
    const even = words.every((each) => each.length === words[0].length);
    const stays = even
        ? words.map((each) => each.map((_, place) => words.every((other) => other[place] === words[0][place])))
        : words.map((each) => {
              const common = words.map((other) => findCommonPieces(each, other));
              return each.map((_, place) => common.every((stays) => stays[place]));
          });
    return words.map((each, index) =>
        each.flatMap((word, place) => Array.from({ length: word.length }, () => !stays[index][place])),
    );
}
