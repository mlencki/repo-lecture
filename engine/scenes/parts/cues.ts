import { z } from 'zod';

export const said = z.string().min(1).max(40).optional().describe('Words of `say` at which it is highlighted.');

/** Where each piece lies in the text, one after another; -1 for one that is not there after the piece before it. */
export function placesOf(text: string, pieces: string[]): number[] {
    let from = 0;
    return pieces.map((piece) => {
        const at = from < 0 ? -1 : text.indexOf(piece, from);
        from = at < 0 ? -1 : at + piece.length;
        return at;
    });
}
