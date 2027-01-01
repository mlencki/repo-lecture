// How wide a text is where it is drawn: the scenes are laid out and a lesson is checked by the same numbers.
import { type Weight, WIDTHS } from '../generated/widths.ts';
import type { Rules } from './rules.ts';

// Widths are not rounded to whole pixels: stage.css asks the browser for `geometricPrecision`, which does not either.
/** How a text is set. `spacing` is what stands between its letters, as a share of its size. */
export type Font = { size: number; weight?: Weight; mono?: true; spacing?: number };
/** `capitals` are read at a smaller size than other text. */
export type TextStyle = Font & { line: number; capitals?: true };

// In the monospace font every character is as wide as the next.
export const ADVANCE = 0.6;
// Characters that font lacks are drawn by another, up to twice as wide: counted as two, none is cut.
const WIDE = /[\u{2E80}-\u{10FFFF}]|\p{Extended_Pictographic}/gu;
/** The width of a text in characters of the monospace font. */
export const columns = (text: string): number => text.replace(WIDE, 'xx').length;

const widthsOf = (weight: Weight) =>
    new Map(WIDTHS[weight].flatMap(([width, characters]) => [...characters].map((each) => [each, width] as const)));
const BY_WEIGHT = { 400: widthsOf(400), 500: widthsOf(500), 600: widthsOf(600) };
/** A picture, in the fonts computers have for them. */
const PICTURE = 1300;
/** Any other letter the font lacks comes from a font of the computer: none is wider than it is tall. */
const UNKNOWN = 1000;

function widthOfLetter(letter: string, weight: Weight): number {
    const widths = BY_WEIGHT[weight];
    const known = widths.get(letter) ?? widths.get(letter.normalize('NFD')[0]);
    if (known !== undefined) return known;
    // Accents and joiners stand on the letter before them.
    if (/[\p{M}\p{Cf}]/u.test(letter)) return 0;
    return /\p{Extended_Pictographic}/u.test(letter) ? PICTURE : UNKNOWN;
}

export function widthOf(text: string, { size, weight = 400, mono, spacing = 0 }: Font): number {
    const between = [...text].length * spacing * size;
    if (mono) return columns(text) * ADVANCE * size + between;
    return between + ([...text].reduce((sum, letter) => sum + widthOfLetter(letter, weight), 0) * size) / 1000;
}

export const widest = (texts: string[], font: Font): number => Math.max(0, ...texts.map((text) => widthOf(text, font)));

export function rowsOf(text: string, width: number, font: Font): number {
    const space = widthOf(' ', font);
    let [rows, filled] = [1, 0];
    for (const word of text.split(/\s+/)) {
        const wide = widthOf(word, font);
        if (filled > 0 && filled + space + wide > width) [rows, filled] = [rows + 1, wide];
        else filled += (filled && space) + wide;
    }
    return rows;
}

/** Nothing when there is no text. */
export const heightOfText = (text: string | undefined, width: number, style: TextStyle): number =>
    text ? rowsOf(text, width, style) * style.line : 0;

/** The size of a text in a room of this width: its own, or a smaller one in which all of it is seen. */
export const sizeWithin = (room: number, text: string, font: Font): number =>
    Math.min(font.size, (font.size * room) / Math.max(1, widthOf(text, font)));

export type Placed = { text: string; font: Font; room: number; path: (string | number)[] };
type Measure = typeof widthOf;
type TextsIn = (measure: Measure) => Placed[];

const LETTER = 0.54;
/** As texts were measured before the widths of the letters were known: a lesson that passed then is not refused now. */
const byCount: Measure = (text, { size, mono }) => text.length * (mono ? ADVANCE : LETTER) * size;

const isCut = ({ text, font, room }: Placed, measure: Measure = widthOf) => measure(text, font) > room;

const describeCut = ({ text, font, room }: Placed) =>
    `"${text}" is ${Math.ceil(widthOf(text, font))} pixels wide and has ${Math.floor(room)}: shorten it`;

/** The texts that are cut on the stage: because they have too many letters, or because their letters are wide. */
function findCut(textsIn: TextsIn, because: 'long' | 'wide'): Placed[] {
    const counted = textsIn(byCount);
    return textsIn(widthOf).filter(
        (text, index) => isCut(text) && isCut(counted[index], byCount) === (because === 'long'),
    );
}

export function refuseLong(textsIn: TextsIn, { issue }: Rules): void {
    for (const text of findCut(textsIn, 'long')) issue(describeCut(text), ...text.path);
}

const warnOf = (text: Placed) => `${text.path.join('.')}: ${describeCut(text)}`;

/** What to tell the author of the texts that `refuseLong` lets pass and that are cut. */
export const warnOfWide = (textsIn: TextsIn): string[] => findCut(textsIn, 'wide').map(warnOf);

/** The same for a kind that refuses none. */
export const warnOfCut = (texts: Placed[]): string[] => texts.filter((text) => isCut(text)).map(warnOf);
