import { readFileSync, statSync } from 'node:fs';
import { imageSize } from 'image-size';
import { resolveVisibleFile } from './visible-file.ts';

const LARGEST_BYTES = 1 << 20;

/** `data` is in base64. */
export type Picture = { data: string; width: number; height: number };
type PictureOrRefusal = { picture: Picture; refused?: undefined } | { picture?: undefined; refused: string };
export type TextOrRefusal = { text: string; refused?: undefined } | { text?: undefined; refused: string };

export function readTextAt(path: string, file: string): TextOrRefusal {
    try {
        if (statSync(path).size > LARGEST_BYTES) return { refused: `${file} is larger than 1 MB` };
        const bytes = readFileSync(path);
        // A zero byte: not text, whatever its name says.
        return bytes.includes(0) ? { refused: `${file} is not text` } : { text: bytes.toString('utf8') };
    } catch {
        return { refused: `${file} cannot be read` };
    }
}

/** The one way a lesson or a document reads the text of the target. */
export function readTargetText(target: string, file: string): TextOrRefusal {
    const found = resolveVisibleFile(target, file);
    return found.refused === undefined ? readTextAt(found.path, file) : { refused: found.refused };
}

export function readTargetPicture(target: string, file: string): PictureOrRefusal {
    const found = resolveVisibleFile(target, file);
    if (found.refused !== undefined) return { refused: found.refused };
    try {
        if (statSync(found.path).size > LARGEST_BYTES) return { refused: `${file} is larger than 1 MB` };
        const bytes = readFileSync(found.path);
        const { width, height } = imageSize(bytes);
        return { picture: { data: bytes.toString('base64'), width, height } };
    } catch {
        return { refused: `${file} cannot be read as a picture` };
    }
}
