import { mostCharacters, outside, PAIR, ROWS, WIDTH } from '../../../scenes/code/layout.ts';
import type { Excerpt } from '../../../scenes/hooks.ts';
import { columns } from '../../../scenes/parts/text.ts';
import { excerptsOf, type Scene } from '../../../scenes/schemas.ts';
import type { TargetReader } from './target-reader.ts';

export type CheckedExcerpts = {
    errors: string[];
    drawn: string[];
    hasPrivateKey: boolean;
};

export function checkExcerpts(scene: Scene, target: TargetReader): CheckedExcerpts {
    const checked = excerptsOf(scene).map((excerpt) => checkExcerpt(excerpt, target));
    return {
        errors: checked.flatMap(({ errors }) => errors),
        drawn: checked.flatMap(({ drawn }) => drawn),
        hasPrivateKey: checked.some(({ hasPrivateKey }) => hasPrivateKey),
    };
}

function checkExcerpt(excerpt: Excerpt, target: TargetReader): CheckedExcerpts {
    const { file, extra } = excerpt;
    // The scene itself reports the lines of an outline, as a whole.
    const refuse = (error: string) => ({ errors: extra ? [] : [error], drawn: [], hasPrivateKey: false });
    const lines = target.linesOf(file);
    if (typeof lines === 'string') return refuse(lines);
    const problem = outside(excerpt.lines, file, lines.length) ?? findTooManyLines(excerpt);
    if (problem) return refuse(problem);
    const [first, last] = excerpt.rows(lines.length);
    const drawn = lines.slice(first - 1, last);
    return {
        errors: extra ? [] : findWideLines(excerpt, drawn, first),
        drawn,
        hasPrivateKey: target.isPrivateKey(file, first, last),
    };
}

function findTooManyLines({ lines: [first, last] }: Excerpt): string | null {
    const count = last - first + 1;
    return count > ROWS ? `${count} lines are lit; at most ${ROWS} fit` : null;
}

function findWideLines({ file, width }: Excerpt, drawn: string[], first: number): string[] {
    const most = mostCharacters(width);
    return drawn.flatMap((line, index) =>
        columns(line) > most
            ? [
                  `line ${first + index} of ${file} is ${columns(line)} characters wide; at most ${most} fit${whyNarrow(width)}`,
              ]
            : [],
    );
}

function whyNarrow(width: number): string {
    if (width === PAIR.width) return ' in one of two panels';
    return width < WIDTH.alone ? ' beside a path, notes or a question' : '';
}
