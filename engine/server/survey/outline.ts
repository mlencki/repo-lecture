import { languageOf } from '../../shared/languages.ts';
import { leaveOutSecret } from '../target/secrets.ts';
import { type AstGrepView, type FileOutline, runAstGrep } from './ast-grep.ts';
import { shortenPaths, summarizeFolders } from './folders.ts';
import type { Target } from './open-target.ts';

export const MOST_CHARACTERS = 25_000;
const MOST_FOLDERS = 300;
const LONGEST_NAME = 200;
const NAMES_IN_CUT_LIST = [30, 10];
const MOST_NAMELESS_PATHS = 5;

export type Outline = { view: AstGrepView | 'cut names' | 'folders'; text: string };

export function outlineFiles(target: Target, files: string[], rules: string[]): Outline {
    if (files.join('\n').length <= MOST_CHARACTERS) {
        const outline = findShortView(target, files, rules);
        if (outline) return outline;
    }
    return { view: 'folders', text: `${summarizeFolders(files, MOST_FOLDERS).join('\n')}\n` };
}

export function outlineWhole(target: Target, files: string[], rules: string[]): Outline {
    return { view: 'digest', text: format(runAstGrep(target, files, 'digest', rules), files) };
}

function findShortView(target: Target, files: string[], rules: string[]): Outline | undefined {
    const whole = outlineWhole(target, files, rules);
    if (isShort(whole)) return whole;
    const named = runAstGrep(target, files, 'names', rules);
    const shorter: Outline[] = [
        { view: 'names', text: format(named, files) },
        ...NAMES_IN_CUT_LIST.map((most): Outline => ({ view: 'cut names', text: format(named, files, most) })),
    ];
    return shorter.find(isShort);
}

const isShort = ({ text }: Outline) => text.length <= MOST_CHARACTERS;

function format(outlines: FileOutline[], files: string[], mostNames = Number.POSITIVE_INFINITY): string {
    const blocks = outlines.map(({ file, lines }) =>
        [file, ...lines.map((line) => formatLine(line, mostNames)), ''].join('\n'),
    );
    return [...blocks, ...describeNameless(outlines, files)].join('\n');
}

function formatLine(line: string, mostNames: number): string {
    // A signature may hold a token that was written into the code.
    const safe = leaveOutSecret(line);
    if (safe !== line) return safe;
    if (/^ *\d+: /.test(line)) return cutName(line);
    const names = line.split(', ').map(cutName);
    if (names.length <= mostNames) return names.join(', ');
    return `${names.slice(0, mostNames).join(', ')} … and ${names.length - mostNames} more`;
}

const cutName = (name: string) => (name.length > LONGEST_NAME ? `${name.slice(0, LONGEST_NAME)}…` : name);

/** They are not empty, so whoever reads the outline has to know of them. */
function describeNameless(outlines: FileOutline[], files: string[]): string[] {
    const named = new Set(outlines.map(({ file }) => file));
    const languages = Map.groupBy(files, (file) => languageOf(file) ?? 'other files');
    const lines = [...languages].flatMap(([language, all]) => {
        const nameless = all.filter((file) => !named.has(file));
        if (!nameless.length) return [];
        return [
            `  ${language}: ${nameless.length} of ${all.length}`,
            ...shortenPaths(nameless, MOST_NAMELESS_PATHS).map((path) => `    ${path}`),
        ];
    });
    return lines.length ? [['files without a name found', ...lines, ''].join('\n')] : [];
}
