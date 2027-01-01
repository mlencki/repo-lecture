// A speech model misreads `CLI`, `K8s` or `=>`: the voice is given a spoken form, the viewer reads the written one.
// The tool's pairs are in voice/respellings.txt, those of a course in "spoken" of course.json.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Course } from '../course/course.ts';
import { readReadableDocument } from '../course/documents.ts';
import { ENGINE } from '../paths.ts';

/** A comment starts with "# " or "##". */
const readWordList = (name: string) =>
    readFileSync(join(ENGINE, 'voice', name), 'utf8')
        .split(/\r?\n/)
        .filter((line) => line.trim() && !/^#(?:[# ]|$)/.test(line));

const SHIPPED_PAIRS = readWordList('respellings.txt').map((line): [string, string] => {
    const pair = line.match(/^(.+?)(?:\t| {2,})\s*(.+?)\s*$/);
    if (!pair) throw new Error(`respellings.txt: "${line}" is not a written form, two spaces, and a spoken form`);
    return [pair[1], pair[2]];
});
const KNOWN_TERMS = readWordList('heard.txt');

const LETTER = /[\p{L}\p{N}_]/u;
const wordsIn = (text: string) => text.match(/[\p{L}\p{N}_]+/gu) ?? [];
/** Letters mixed with digits (not "2nd"), abbreviations, and capitals in a row inside a name ("TypeORM"). */
const OFTEN_MISREAD = /^(?=.*\p{L})(?=.*\d)(?!\d+(?:st|nd|rd|th)$)|^\p{Lu}{2,5}$|\p{Lu}{2}.*\p{Ll}|\p{Ll}.*\p{Lu}{2}/u;

export type Speech = {
    toSpoken(say: string): string;
    findMisreadWords(spoken: string): string[];
};

/** The pairs of the course go before those of the tool. */
export function createSpeech(course: Course): Speech {
    const pairs = new Map([...SHIPPED_PAIRS, ...Object.entries(readReadableDocument(course, 'course')?.spoken ?? {})]);
    const anyTerm = matchAnyTerm([...pairs.keys()]);
    const heardRightly = new Set(
        [...KNOWN_TERMS.filter((term) => !pairs.has(term)), ...pairs.values()].flatMap(wordsIn),
    );
    // "APIs" is said rightly when "API" is.
    const isHeardRightly = (word: string) =>
        heardRightly.has(word) || heardRightly.has(word.replace(/(?<=\p{Lu})s$/u, ''));
    return {
        toSpoken: (say) =>
            say.replace(anyTerm, (term: string, at: number) => {
                const { before, after } = gapsAround(term, say[at - 1], say[at + term.length]);
                return `${before}${pairs.get(term)}${after}`;
            }),
        findMisreadWords: (spoken) =>
            [...new Set(wordsIn(spoken))].filter((word) => OFTEN_MISREAD.test(word) && !isHeardRightly(word)),
    };
}

/** The longest first: at one place the first that fits is taken. */
const matchAnyTerm = (terms: string[]): RegExp =>
    new RegExp(
        terms
            .sort((a, b) => b.length - a.length)
            .map(matchWholeTerm)
            .join('|'),
        'gu',
    );

/** No letter, digit or underscore may touch the first or last one of a term; a sign needs no such edge. */
function matchWholeTerm(term: string): string {
    const start = LETTER.test(term[0]) ? `(?<!${LETTER.source})` : '';
    const end = LETTER.test(term.at(-1) as string) ? `(?!${LETTER.source})` : '';
    return `${start}${RegExp.escape(term)}${end}`;
}

/** A sign becomes a word of its own; what opens or closes a phrase stays close to it. */
function gapsAround(term: string, previous?: string, next?: string): { before: string; after: string } {
    const isApartBefore = LETTER.test(term[0]) || previous === undefined || /[\s([{"']/.test(previous);
    const isApartAfter = LETTER.test(term.at(-1) as string) || next === undefined || /[\s.,;:!?)\]}"']/.test(next);
    return { before: isApartBefore ? '' : ' ', after: isApartAfter ? '' : ' ' };
}
