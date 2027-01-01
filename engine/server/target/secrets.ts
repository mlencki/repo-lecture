import { Refused } from '../../shared/refused.ts';

// Only the formats everybody knows: a few sentences and a screen of code are held against them, not a repository. That
// is why no scanner with its hundreds of rules is brought in.
// The texts may be hostile, so a pattern reads each text once: none may begin again inside what it has just read.
// That is why some look at what stands before them.
const TOKEN_FORMATS: [string, RegExp][] = [
    ['an AWS access key', /\b(AKIA|ASIA)[0-9A-Z]{16}\b/],
    ['a GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/],
    ['a GitLab token', /\bglpat-[A-Za-z0-9_-]{20,}/],
    ['an npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
    ['a Slack token', /\b(xox[abprs]|xapp-\d)-[A-Za-z0-9-]{10,}/],
    ['a PyPI token', /\bpypi-AgE[A-Za-z0-9_-]{50,}/],
    ['a Hugging Face token', /\bhf_[A-Za-z0-9]{34}\b/],
    ['a SendGrid key', /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}/],
    ['a DigitalOcean token', /\bdo[opr]_v1_[a-f0-9]{64}\b/],
    ['a Stripe key', /\b[sr]k_live_[A-Za-z0-9]{16,}/],
    ['a Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
    ['a Google client secret', /\bGOCSPX-[A-Za-z0-9_-]{28}/],
    // Words joined by hyphens to its end, each with a small number or none, are a name, such as a CSS class.
    [
        'an API key',
        /(?<![\w-])sk-(ant-|proj-)?(?=[A-Za-z0-9_-]*\d)(?![a-z]+\d{0,2}(?:-[a-z]*\d{0,2})+(?![\w-]))[A-Za-z0-9_-]{24,}/,
    ],
    ['a signed token', /(?<![\w-])eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
];

/** `://name:password@` */
const LOGIN = /:\/\/([^\s/?#:@"'`<>]*):([^\s/?#@"'`]+)@/g;
/** ${PASS:-none}, {{pw}}, %{pw}: a brace that is never closed, or closed beyond the address, belongs to something else. */
const IN_BRACES = /[$%]?\{(?:[^{}\s/@"'`]|\$?\{[^{}\s/@"'`]*\})*\}/g;
const PLACEHOLDER =
    /^((\$+\w+)+|[$%]?\(.*\)\w?|<.*>|\[.*\]|%[sd]|\*+|\.+|x+|((your|my)[-_]?)?pass(word|wd)?|pwd?|secret|change_?me|example)$/i;

/** postgres:postgres keeps nothing secret. */
const hasPassword = (text: string): boolean =>
    [...text.replace(IN_BRACES, '$$PLACE').matchAll(LOGIN)].some(
        ([, name, password]) => password !== name && !PLACEHOLDER.test(password),
    );

const KEY_EDGE = /-----(BEGIN|END) [A-Z ]*PRIVATE KEY(?: BLOCK)?-----/g;
// A header alone is no key: every program that reads keys holds one. Before the body may stand lines of `Name:
// value`, and in a string of code line ends written out as \n, quotes and signs.
const KEY_BODY =
    /^(?:[\s"'`+,;*#/|-]|\\[rn])*(?:\w[\w-]*:[^\r\n\\]*(?:[\r\n]|\\[rn])(?:[\s"'`+,;*#/|-]|\\[rn])*)*[A-Za-z0-9][A-Za-z0-9+/=]{31,}/;

/** A key without its last line goes on to the next key or to the end of the text. */
function findPrivateKeys(text: string): { from: number; to: number }[] {
    const edges = [...text.matchAll(KEY_EDGE)];
    return edges.flatMap(({ 0: edge, 1: which, index }, at) => {
        const next = edges[at + 1];
        // Each header is held against the text up to the next edge only, so that no part is read for two of them.
        if (which !== 'BEGIN' || !KEY_BODY.test(text.slice(index + edge.length, next?.index))) return [];
        return [{ from: index, to: next?.[1] === 'END' ? next.index + next[0].length : (next?.index ?? text.length) }];
    });
}

function createLineLookup(text: string): (index: number) => number {
    const starts = [0];
    for (let index = text.indexOf('\n'); index >= 0; index = text.indexOf('\n', index + 1)) starts.push(index + 1);
    return (index) => {
        let [low, high] = [0, starts.length - 1];
        while (low < high) {
            const middle = (low + high + 1) >> 1;
            if (starts[middle] <= index) low = middle;
            else high = middle - 1;
        }
        return low + 1;
    };
}

export const PRIVATE_KEY = 'a private key';

/** Counted from 1. A screen of code may show only some of them. */
export function privateKeyLines(text: string): [number, number][] {
    const lineAt = createLineLookup(text);
    return findPrivateKeys(text).map(({ from, to }) => [lineAt(from), lineAt(to)]);
}

/** The kinds of secret, never the secrets themselves. */
export function findSecrets(text: string): string[] {
    return [
        ...(findPrivateKeys(text).length ? [PRIVATE_KEY] : []),
        ...(hasPassword(text) ? ['a password in an address'] : []),
        ...TOKEN_FORMATS.filter(([, format]) => format.test(text)).map(([kind]) => kind),
    ];
}

export const findSecret = (text: string): string | null => findSecrets(text)[0] ?? null;

const leftOut = (kind: string) => `(left out: ${kind})`;

export function leaveOutSecret(line: string): string {
    const kind = findSecret(line);
    return kind ? leftOut(kind) : line;
}

// The change of a file may show the middle of a key without its first line. The lines of a key are of one length, with
// small and capital letters and digits; the last may be shorter. A hash in hexadecimal has no capitals.
const SIGNS = String.raw`[ \t|*\\+-]{0,40}`;
const MIXED = String.raw`(?=[^\n]*\d)(?=[^\n]*[a-z])(?=[^\n]*[A-Z])`;
const KEY_TEXT = String.raw`[A-Za-z0-9+/]{60,76}\r?`;
const KEY_LINE = `${MIXED}${SIGNS}${KEY_TEXT}`;
// Git repeats in the head of a change the last line before it that begins with a letter.
const HEAD_WITH_KEY = new RegExp(`^${SIGNS}@@ [^@\n]*@@+ ${MIXED}${KEY_TEXT}$`);
const PIECE_OF_KEY = new RegExp(
    String.raw`^${KEY_LINE}(?:\n${KEY_LINE})*\n${SIGNS}[A-Za-z0-9+/]{1,76}={0,2}\r?$`,
    'gm',
);

function piecesOfKeys(text: string): [number, number][] {
    const lineAt = createLineLookup(text);
    return [...text.matchAll(PIECE_OF_KEY)].map(({ 0: piece, index }) => [lineAt(index), lineAt(index + piece.length)]);
}

/** Line by line, so that all others stay as they are. */
export function leaveOutSecrets(text: string): string {
    const isIn = (parts: [number, number][], line: number) =>
        parts.some(([first, last]) => first <= line && line <= last);
    const [keys, pieces] = [privateKeyLines(text), piecesOfKeys(text)];
    const describe = (line: string, number: number) => {
        if (isIn(keys, number)) return leftOut(PRIVATE_KEY);
        return isIn(pieces, number) || HEAD_WITH_KEY.test(line)
            ? leftOut('what may be a private key')
            : leaveOutSecret(line);
    };
    return text
        .split('\n')
        .map((line, index) => describe(line, index + 1))
        .join('\n');
}

/** The error does not say the text back. */
export function refuseSecret(text: string, name: string): string {
    const kind = findSecret(text);
    if (kind) throw new Refused(`${name} looks like a secret (${kind}) and was not kept`);
    return text;
}

/** The names of fields too. */
export function collectTexts(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(collectTexts);
    return value && typeof value === 'object' ? Object.entries(value).flat().flatMap(collectTexts) : [];
}
