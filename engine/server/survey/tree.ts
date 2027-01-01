import { languageOf } from '../../shared/languages.ts';
import type { Target } from './open-target.ts';

type FileSize = { source: { file: string }; language: string | null; lines: number | null };

export function listFiles(target: Pick<Target, 'files' | 'read'>): FileSize[] {
    return target.files.map((file) => {
        const text = target.read(file);
        return { source: { file }, language: languageOf(file), lines: text === null ? null : countLines(text) };
    });
}

function countLines(text: string): number {
    if (text === '') return 0;
    return text.split('\n').length - Number(text.endsWith('\n'));
}
