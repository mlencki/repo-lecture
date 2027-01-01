// biome-ignore-all lint/suspicious/noTemplateCurlyInString: the addresses held here are written as a shell writes them
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkLesson } from '../engine/server/lesson/check.ts';
import {
    collectTexts,
    findSecret,
    findSecrets,
    leaveOutSecrets,
    privateKeyLines,
} from '../engine/server/target/secrets.ts';
import { copyDemo, course } from './helpers.ts';

const ID = '01-01-an-order';

/** A copy of the demo whose lesson was changed. */
function changed(change: (lesson: any) => void, demo = copyDemo()) {
    const file = join(demo.dir, 'lessons', `${ID}.json`);
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    change(lesson);
    writeFileSync(file, JSON.stringify(lesson));
    return { ...demo, c: course(demo.env) };
}

// Each is made up here, in the shape of the real thing, with a text that only looks like it.
const BODY = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7';
test.each([
    ['a private key', `-----BEGIN PRIVATE KEY-----\n${BODY}`, '-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----'],
    ['an AWS access key', `AKIA${'A1B2'.repeat(4)}`, `AKIA${'A1B2'.repeat(4).slice(1)}`],
    ['a GitHub token', `ghp_${'a1B2'.repeat(9)}`, `ghp_${'a1B2'.repeat(9).slice(1)}`],
    ['a GitLab token', `glpat-${'a1B2'.repeat(5)}`, `glpat-${'a1B2'.repeat(4)}`],
    ['an npm token', `npm_${'a1B2'.repeat(9)}`, `npm_${'a1B2'.repeat(9)}c`],
    ['a Slack token', `xoxb-${'12345'.repeat(2)}`, `xoxb-${'1234'.repeat(2)}`],
    ['a Stripe key', `sk_live_${'a1B2'.repeat(4)}`, `sk_test_${'a1B2'.repeat(4)}`],
    ['a Google API key', `AIza${'a1B2c'.repeat(7)}`, `AIza${'a1B2c'.repeat(7)}d`],
    ['an API key', `sk-proj-${'a1B2'.repeat(6)}`, `sk-${'spinner-'.repeat(4)}wrapper`],
    ['an API key', `sk-svcacct-abc-${'1234'.repeat(5)}`, 'sk-spinner-cube9-rotating-bounce-delay-2'],
    ['a Slack token', `xapp-1-A0B1C2D3-${'12345'.repeat(2)}-${'a1b2'.repeat(8)}`, 'xapp-1-A0B1'],
    ['a PyPI token', `pypi-AgEIcHlwaS5vcmc${'a1B2'.repeat(16)}`, `pypi-AgEIcHlwaS5vcmc${'a1B2'.repeat(4)}`],
    ['a Hugging Face token', `hf_${'aBcD1'.repeat(6)}aBcD`, `hf_${'aBcD1'.repeat(6)}`],
    [
        'a SendGrid key',
        `SG.${'a1B2'.repeat(5)}ab.${'a1B2'.repeat(10)}abc`,
        `SG.${'a1B2'.repeat(5)}.${'a1B2'.repeat(10)}`,
    ],
    ['a Google client secret', `GOCSPX-${'a1B2'.repeat(7)}`, `GOCSPX-${'a1B2'.repeat(5)}`],
    ['a DigitalOcean token', `dop_v1_${'a1b2'.repeat(16)}`, `dop_v1_${'a1b2'.repeat(10)}`],
    [
        'a password in an address',
        'postgres://shop:s3cr3t-pw@db.internal:5432/shop',
        'postgres://shop@db.internal:5432/shop',
    ],
    ['a password in an address', 'redis://:p%40ssw0rd9@cache', 'redis://:@cache'],
    ['a password in an address', 'https://bot:a1b2c3d4@git.shop.io/x.git', 'https://bot:${TOKEN}@git.shop.io/x.git'],
    [
        'a signed token',
        `eyJ${'a1B2'.repeat(3)}.eyJ${'a1B2'.repeat(3)}.${'a1B2'.repeat(3)}`,
        `eyJ${'a1B2'.repeat(3)}.eyJ${'a1B2'.repeat(3)}`,
    ],
])('every format of secret is found, and what only looks like it is not: %s', (name, secret, near) => {
    expect(findSecret(`the value is ${secret} here`)).toBe(name);
    expect(findSecret(`the value is ${near} here`)).toBeNull();
});

test('a secret in what is said is refused, and is not given back', () => {
    const token = `ghp_${'a1B2'.repeat(9)}`;
    const { c } = changed(
        (lesson) => (lesson.segments[3].say = `The handler then sends the token ${token} to the caller.`),
    );
    expect(checkLesson(c, ID).errors).toEqual([
        'segment 4: what is said or shown looks like a secret (a GitHub token)',
    ]);
    expect(JSON.stringify(checkLesson(c, ID))).not.toContain(token);
});

test('a private key written on one line, its line ends as two characters each, is a private key', () => {
    expect(findSecret(`{"key": "-----BEGIN PRIVATE KEY-----\\n${BODY}\\n-----END PRIVATE KEY-----\\n"}`)).toBe(
        'a private key',
    );
    expect(
        findSecret(
            `"-----BEGIN RSA PRIVATE KEY-----\\r\\nProc-Type: 4,ENCRYPTED\\r\\nDEK-Info: AES-128-CBC,0A1B\\r\\n\\r\\n${BODY}"`,
        ),
    ).toBe('a private key');
    expect(
        findSecret(`-----BEGIN RSA PRIVATE KEY-----\nProc-Type: 4,ENCRYPTED\nDEK-Info: AES-128-CBC,0A1B\n\n${BODY}`),
    ).toBe('a private key');
    expect(findSecret('const HEADER = "-----BEGIN PRIVATE KEY-----\\n";')).toBeNull();
});

test('a header of a key followed by many names and values is told from a key at once', () => {
    const started = performance.now();
    // Without a body: every way of reading the pairs has to fail, and there must not be many ways.
    expect(findSecret(`-----BEGIN PRIVATE KEY----- ${'a: b '.repeat(60)}`)).toBeNull();
    expect(findSecret(`-----BEGIN PRIVATE KEY-----\n${'a: b \n'.repeat(60)}`)).toBeNull();
    expect(findSecret(`-----BEGIN PRIVATE KEY-----\\n${'a: b\\n'.repeat(60)}`)).toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
});

test('secrets: a key needs its body to be one, a class name is none, and other kinds of key are', () => {
    expect(findSecret("const HEADER = '-----BEGIN PRIVATE KEY-----';")).toBeNull();
    expect(findSecret('-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7')).toBe(
        'a private key',
    );
    expect(findSecret('-----BEGIN PGP PRIVATE KEY BLOCK-----\n\nlQOYBGXk3aABCADGmH5vP0sT1uYw8rQ2nK4jL6')).toBe(
        'a private key',
    );
    expect(findSecret('the class sk-three-bounce-loading-indicator-wrapper')).toBeNull();
    expect(findSecret(`sk-ant-${'a1B2'.repeat(8)}`)).toBe('an API key');
});

test('the title of a lesson is held against the formats of secrets too: the stage draws it', () => {
    const { c } = changed((lesson) => (lesson.title = `ghp_${'a1B2c3'.repeat(6)}`));
    expect(checkLesson(c, ID).errors).toEqual(['the title or the module looks like a secret (a GitHub token)']);
});

test('an address whose password only holds the place of one has no secret in it', () => {
    for (const password of [
        '$PASS',
        '${PASS:-none}',
        '$(cat pw)',
        '<password>',
        '{password}',
        '{{ pw }}',
        '%s',
        '%(pw)s',
        '***',
        '${{secrets.PASS}}',
        '${PASS:-${DEFAULT}}',
        '%{pw}',
        '${A}${B}',
        '...',
        'password',
        'PASS',
        'changeme',
        'xxxx',
        'shop',
    ])
        expect(findSecret(`postgres://shop:${password}@db/shop`), password).toBeNull();
    expect(findSecret('postgres://${USER:-shop}:${PASS:-none}@db/shop')).toBeNull();
    expect(findSecret('see http://localhost:8600/@fs and mail a@example.com')).toBeNull();
});

test('a password that only begins like a placeholder, or has a brace in it, is a password', () => {
    for (const password of [
        's3cr3t{2026}',
        '*9xK2mPq',
        '$uperS3cret!9',
        '(9xK2mPq',
        '[9xK2mPq',
        '<9xK2mPq',
        '{9xK2mPq',
    ])
        expect(findSecret(`postgres://shop:${password}@db/shop`), password).toBe('a password in an address');
    // Neither do the braces of the code around it make it one.
    expect(findSecret("connect({url:'postgres://shop:s3cr3t-pw@db'})")).toBe('a password in an address');
});

test('every kind of secret in a text is named once, for whoever looks through a whole file', () => {
    const token = `ghp_${'a1B2'.repeat(9)}`;
    expect(findSecrets(`${token} AKIA${'A1B2'.repeat(4)} ${token}`)).toEqual(['an AWS access key', 'a GitHub token']);
    expect(findSecrets('nothing here')).toEqual([]);
});

const KEY = [
    '-----BEGIN RSA PRIVATE KEY-----',
    ...Array.from({ length: 24 }, () => `${BODY}abcdefgh`),
    '-----END RSA PRIVATE KEY-----',
];

test('the lines a private key takes in a file are told, from its first to its last', () => {
    expect(privateKeyLines(['const a = 1;', ...KEY, 'const b = 2;'].join('\n'))).toEqual([[2, 27]]);
    // In a string of code each line may stand in quotes of its own.
    expect(
        privateKeyLines(
            [
                `const key = '-----BEGIN PRIVATE KEY-----\\n' +`,
                `    '${BODY}\\n' +`,
                `    '-----END PRIVATE KEY-----';`,
            ].join('\n'),
        ),
    ).toEqual([[1, 3]]);
    // One that never ends goes on to the end of the file; a header alone is only what a reader of keys looks for.
    expect(privateKeyLines([...KEY.slice(0, 3), 'x'].join('\n'))).toEqual([[1, 4]]);
    expect(
        privateKeyLines(
            ["pem.replace('-----BEGIN PRIVATE KEY-----', '')", "   .replace('-----END PRIVATE KEY-----', '');"].join(
                '\n',
            ),
        ),
    ).toEqual([]);
});

test('lines from the middle of a private key are refused though its first line is not among them; those beside it are shown', () => {
    const showing = (lines: [number, number]) => {
        const { target, c } = changed((lesson) => {
            lesson.segments[1].scene = { type: 'code', file: 'src/key.js', lines };
        });
        writeFileSync(
            join(target, 'src/key.js'),
            [
                ...Array.from({ length: 30 }, (_, at) => `const a${at} = ${at};`),
                'export const key = `',
                ...KEY,
                '`;',
            ].join('\n'),
        );
        return checkLesson(c, ID).errors;
    };
    expect(showing([42, 44])).toEqual(['segment 2: what is said or shown looks like a secret (a private key)']);
    expect(showing([1, 3])).toEqual([]);
});

test('the text of a picture is held against the formats of secrets', () => {
    const drawing = (text: string) => {
        const { target, c } = changed((lesson) => {
            Object.assign(lesson.segments[1], {
                scene: { type: 'picture', file: 'docs/shop.svg', shows: 'The shop' },
                general: true,
            });
        });
        mkdirSync(join(target, 'docs'), { recursive: true });
        writeFileSync(
            join(target, 'docs/shop.svg'),
            `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><!-- ${text} --></svg>`,
        );
        return checkLesson(c, ID).errors;
    };
    expect(drawing(`ghp_${'a1B2'.repeat(9)}`)).toEqual([
        'segment 2: what is said or shown looks like a secret (a GitHub token)',
    ]);
    expect(drawing('drawn by hand')).toEqual([]);
});

test('the names of the fields of a value are texts of it too', () => {
    expect(collectTexts({ spoken: { CLI: 'C L I' }, list: ['a', { b: 1 }] }).sort()).toEqual([
        'C L I',
        'CLI',
        'a',
        'b',
        'list',
        'spoken',
    ]);
});

test('no text makes a format be tried again and again from every place', () => {
    const fill = (piece: string) => piece.repeat(Math.ceil((1 << 20) / piece.length));
    const header = '-----BEGIN PRIVATE KEY-----';
    for (const text of [
        header + fill(' '),
        header + fill('\n'),
        header + fill('\\n'),
        header + fill('a: b\n'),
        fill(header),
        fill(`${header}a:`),
        fill('-----BEGIN '),
        fill('eyJ-'),
        fill(`eyJ${'a'.repeat(10)}.`),
        fill('sk-'),
        fill('sk-a-'),
        fill('glpat-'),
        fill('github_pat_'),
        fill('://a:'),
        fill('://'),
        `://${fill('a:')}`,
        `://a:${fill('{')}`,
        `://a:${fill('{}')}`,
        `://a:${fill('{{}')}`,
        `://a:{${fill('{a}')}`,
        `${header}${fill('-')}`,
        `${header}${fill('a-')}`,
        `${header}${fill('- ')}`,
        fill('pypi-AgE'),
        fill('SG.'),
        fill('sk-a-1'),
        `://a:${fill('$')}`,
        `://a:${fill('.')}`,
        fill('AKIA'),
    ]) {
        const started = performance.now();
        findSecrets(text);
        expect(performance.now() - started, JSON.stringify(text.slice(0, 40))).toBeLessThan(500);
    }
});

test('nor is the piece of a key looked for again and again', () => {
    const signs = '+'.repeat(1 << 20);
    for (const text of [signs, `${signs}aB1`, `@@ ${signs}`, `${'aB1x'.repeat(16)}\n`.repeat(1 << 14)]) {
        const started = performance.now();
        leaveOutSecrets(text);
        expect(performance.now() - started, JSON.stringify(text.slice(-40))).toBeLessThan(500);
    }
});
