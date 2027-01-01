import { codeToTokensBase } from 'shiki';
import type { Source } from '../../../scenes/hooks.ts';
import { excerptsOf } from '../../../scenes/schemas.ts';
import { grammarOf } from '../../../shared/languages.ts';
import type { Token } from '../../../shared/lesson/film.ts';
import type { Lesson } from '../../../shared/lesson/schema.ts';

function tokenKind(scopes: string[]): Token['kind'] {
    if (scopes.some((scope) => scope.startsWith('comment'))) return 'comment';
    if (scopes.some((scope) => scope.startsWith('string'))) return 'string';
    const last = scopes.at(-1) ?? '';
    if (last.startsWith('constant.numeric')) return 'number';
    if (last.startsWith('entity.name.function') || last.startsWith('support.function')) return 'function';
    if ((last.startsWith('keyword') && !last.startsWith('keyword.operator')) || last.startsWith('storage'))
        return 'keyword';
    return 'plain';
}

export async function tokenizeLines(lines: string[], file: string): Promise<Token[][]> {
    const grammar = grammarOf(file);
    if (!grammar) return lines.map((line) => [{ text: line, kind: 'plain' }]);
    // Without a limit of time: shiki cuts each line twice, and on a busy computer the limit may stop only one of
    // the two, which it does not survive.
    const tokenized = await codeToTokensBase(lines.join('\n'), {
        lang: grammar,
        theme: 'github-dark',
        includeExplanation: true,
        tokenizeTimeLimit: 0,
    });
    return tokenized.map((line) => {
        const pieces = line.flatMap(({ explanation = [] }) => explanation);
        return joinNeighbours(
            pieces.map(({ content, scopes }) => ({
                text: content,
                kind: tokenKind(scopes.map(({ scopeName }) => scopeName)),
            })),
        );
    });
}

function joinNeighbours(tokens: Token[]): Token[] {
    const joined: Token[] = [];
    for (const { text, kind } of tokens) {
        const last = joined.at(-1);
        if (last?.kind === kind) last.text += text;
        else joined.push({ text, kind });
    }
    return joined;
}

export type TokenizedFile = {
    rows: Token[][];
    lineCount: number;
};

/** A colour depends on no line below it, so a file is read only to the last line that is drawn. */
export async function tokenizeShownFiles(lesson: Lesson, source: Source): Promise<Map<string, TokenizedFile>> {
    const drawn = new Map<string, { lines: string[]; last: number }>();
    for (const { file, rows } of lesson.segments.flatMap(({ scene }) => (scene ? excerptsOf(scene) : []))) {
        const { lines, last } = drawn.get(file) ?? { lines: source.linesOf(file), last: 0 };
        drawn.set(file, { lines, last: Math.max(last, rows(lines.length)[1]) });
    }
    const tokenized = new Map<string, TokenizedFile>();
    for (const [file, { lines, last }] of drawn) {
        tokenized.set(file, { rows: await tokenizeLines(lines.slice(0, last), file), lineCount: lines.length });
    }
    return tokenized;
}
