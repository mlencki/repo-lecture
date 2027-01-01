import { execFileSync } from 'node:child_process';
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    symlinkSync,
    utimesSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { bundledLanguages } from 'shiki';
import { expect, test } from 'vitest';
import { fileNamesIn } from '../engine/server/files/read.ts';
import { measureHistory } from '../engine/server/lesson/film/path-history.ts';
import { outlineRules } from '../engine/server/survey/ast-grep.ts';
import { shortenPaths, summarizeFolders } from '../engine/server/survey/folders.ts';
import { readHistory } from '../engine/server/survey/history.ts';
import { describeLandmarks } from '../engine/server/survey/landmarks.ts';
import { openTarget } from '../engine/server/survey/open-target.ts';
import { MOST_CHARACTERS, outlineFiles } from '../engine/server/survey/outline.ts';
import { survey } from '../engine/server/survey/survey.ts';
import { listFiles } from '../engine/server/survey/tree.ts';
import { isSecret } from '../engine/server/target/secret-files.ts';
import { grammarOf, isCode, languageOf } from '../engine/shared/languages.ts';
import { copyDemo, course, lecture, ROOT, run, scratch } from './helpers.ts';

const factsOf = (dir: string, file: string) => readFileSync(join(dir, 'facts', file), 'utf8');

/** A target of these files, outside any repository. */
function targetOf(files: Record<string, string>): string {
    const target = scratch('target');
    for (const [file, text] of Object.entries(files)) {
        mkdirSync(dirname(join(target, file)), { recursive: true });
        writeFileSync(join(target, file), text);
    }
    return target;
}

const RULES = outlineRules({ dir: '/nowhere' });

function outlineOf(files: Record<string, string>) {
    const target = openTarget({ target: targetOf(files) });
    return outlineFiles(target, target.files, RULES);
}

test('a survey writes the files, the landmarks and the outline of a target, one fact to a line', () => {
    const { dir, target, env } = copyDemo();
    for (const folder of ['vendor/lib', 'tests']) mkdirSync(join(target, folder), { recursive: true });
    writeFileSync(join(target, 'vendor/lib/package.json'), '{}');
    writeFileSync(join(target, 'vendor/lib/index.js'), 'export function vendored() {}\n');
    writeFileSync(join(target, 'tests/orders.test.js'), 'function helper() {}\n');
    // Dependencies kept in git are listed, and are not what the course is about. Nothing is committed: there is no history.
    execFileSync('git', ['-C', target, 'init', '-q']);
    execFileSync('git', ['-C', target, 'add', '.']);
    const outcomes = survey(course(env));
    expect(outcomes.filter(({ error }) => error)).toEqual([]);
    expect(readdirSync(join(dir, 'facts')).sort()).toEqual(['landmarks.txt', 'outline.txt', 'tree.json']);
    const tree = factsOf(dir, 'tree.json');
    expect(JSON.parse(tree).files).toHaveLength(13);
    expect(tree).toContain('\n{"source":{"file":"src/orders/create.js"},"language":"JavaScript","lines":13},\n');
    expect(factsOf(dir, 'landmarks.txt')).toMatch(
        /manifests\n {2}package\.json\n\n.*tests\n {2}tests\/orders\.test\.js\n$/s,
    );
    expect(factsOf(dir, 'outline.txt')).toMatch(/^src\/orders\/create\.js\n *\d+: export .*createOrder/m);
    expect(factsOf(dir, 'outline.txt')).not.toMatch(/vendored|helper/);
});

test('facts of an earlier survey do not outlive the next one, also when the target cannot be opened any more', () => {
    const { dir, target, env } = copyDemo();
    mkdirSync(join(dir, 'facts'));
    writeFileSync(join(dir, 'facts/symbols.json'), '{}');
    survey(course(env));
    expect(existsSync(join(dir, 'facts/symbols.json'))).toBe(false);
    mkdirSync(join(target, '.git'));
    writeFileSync(join(target, '.git/HEAD'), 'x');
    expect(() => survey(course(env))).toThrow(/^git cannot list the files of the target/);
    expect(readdirSync(join(dir, 'facts'))).toEqual([]);
});

test('a course with probes of its own is surveyed without them, and told so', () => {
    const { dir, env } = copyDemo();
    mkdirSync(join(dir, 'probes/languages'), { recursive: true });
    writeFileSync(join(dir, 'probes/routes.ts'), "throw new Error('it was run');\n");
    writeFileSync(join(dir, 'probes/languages/css.scm'), '; css: .css\n');
    const { status, stdout, stderr } = lecture(env, 'survey');
    expect([status, stdout]).toEqual([0, expect.stringMatching(/^facts\/tree\.json {2}10 files$/m)]);
    expect(stderr).toMatch(
        /^warning probes\/languages\/css\.scm, probes\/routes\.ts: the survey no longer runs probes a course brings/,
    );
    expect(existsSync(join(dir, 'probes/routes.ts'))).toBe(true);
});

test.each([
    ['a.ts', 'export interface Cart { id: string }\nexport const total = (cart: Cart) => 1;\n', ['Cart', 'total']],
    ['a.tsx', 'export const View = memo(function View() { return <p />; });\n', ['View']],
    ['a.js', 'export class Orders { create() {} }\nfunction inner() {}\n', ['Orders', 'create', 'inner']],
    [
        'b.ts',
        'export const total = (cart: Cart) => 1\nexport const a = 1, b = 2\nexport let count: number = 3\nexport const last = 1;\n',
        ['total', 'a', 'b', 'count', 'last'],
    ],
    ['b.tsx', 'export const View = () => <p />\nexport const Page: FC = () => <p />\n', ['View', 'Page']],
    [
        'b.js',
        'export const total = (cart) => 1\nexport let count = 3\nexport const last = 1;\n',
        ['total', 'count', 'last'],
    ],
    [
        'c.js',
        'var Cart = {};\nCart.total = function (cart) {};\nexports.pay = () => 1\n',
        ['Cart', 'Cart.total', 'exports.pay'],
    ],
    ['a.py', 'class Orders:\n    def create(self): pass\n\ndef pay(): pass\n', ['Orders', 'create', 'pay']],
    [
        'a.go',
        'package a\n\ntype Order struct{}\n\nfunc (o *Order) Pay() {}\n\nfunc New() {}\n',
        ['Order', 'Pay', 'New'],
    ],
    ['a.rs', 'pub struct Order;\nimpl Order { fn pay(&self) {} }\n', ['Order', 'pay']],
    ['A.java', 'class Orders { void create() {} }\n', ['Orders', 'create']],
    ['a.kt', 'class Orders { fun create() {} }\n', ['Orders', 'create']],
    ['a.swift', 'class Orders { func create() {} }\n', ['Orders', 'create']],
    ['A.cs', 'class Orders { void Create() {} }\n', ['Orders', 'Create']],
    ['a.c', 'struct order { int id; };\nint pay(void) { return 1; }\n', ['order', 'pay']],
    ['b.c', 'char *copy(int n) {\n}\nstatic char **split(void) {\n}\n', ['copy', 'split']],
    ['b.cpp', 'char *copy(int n) {\n}\nint &pick() {\n}\n', ['copy', 'pick']],
    ['a.cpp', 'class Orders { public: void create(); };\nint pay() { return 1; }\n', ['Orders', 'create', 'pay']],
    ['a.rb', 'class Orders\n  def create; end\nend\n', ['Orders', 'create']],
    ['a.php', '<?php\nclass Orders { function create() {} }\n', ['Orders', 'create']],
    ['a.md', '# Orders\n\n## Paying\n', ['Orders', 'Paying']],
    [
        'a.lua',
        'local function pay() end\nfunction M.create() end\nM.cancel = function(id) end\n',
        ['pay', 'M.create', 'M.cancel'],
    ],
])('the outline names what a file defines: %s', (file, text, defined) => {
    const outline = outlineOf({ [file]: text }).text;
    expect(outline.split('\n')[0]).toBe(file);
    for (const name of defined) expect(outline).toMatch(new RegExp(`\\b${name}\\b`));
});

test('a course brings rules for what only its target needs, and a rules file that is wrong is named', () => {
    const { dir, target, env } = copyDemo();
    mkdirSync(join(dir, 'rules'));
    writeFileSync(join(target, 'deploy.sh'), 'release() {\n  echo\n}\n');
    writeFileSync(
        join(dir, 'rules/bash.yaml'),
        'id: bash-function\nlanguage: Bash\nrole: item\nsymbolType: function\nrule: { kind: function_definition, has: { field: name, pattern: $NAME } }\nname: $NAME\n',
    );
    expect(lecture(env, 'outline', 'deploy.sh')).toMatchObject({ status: 0, stdout: 'deploy.sh\n1: release() {\n' });
    writeFileSync(join(dir, 'rules/broken.yml'), 'id: [\n');
    const outcomes = survey(course(env));
    expect(outcomes.filter(({ error }) => error)).toEqual([
        { file: 'outline.txt', error: expect.stringMatching(/rules\/broken\.yml.*unclosed bracket/) },
    ]);
    expect(existsSync(join(dir, 'facts/tree.json'))).toBe(true);
});

test('a variable is named once, with a semicolon or without', () => {
    const { text } = outlineOf({
        'a.ts': 'export const one = 1;\nexport const two = 2\nexport let three: number = 3;\nconst four = 4\nvar five = 5\n',
    });
    expect(text.match(/^ *\d+: /gm)).toHaveLength(5);
});

test('an outline too long to be read at once becomes shorter: names, then lists that say how many names are left out, then folders', () => {
    const ofSize = (functions: number, parameters: string) => {
        const text = Array.from(
            { length: functions },
            (_, index) => `export function handler${index}(${parameters}) {}\n`,
        ).join('');
        return outlineOf({ 'src/a.js': text, 'src/b.js': 'export function small() {}\n' });
    };
    const names = ofSize(500, 'request, response, next, error');
    expect(names.view).toBe('names');
    expect(names.text).toMatch(/handler0, .*handler499\n/);
    const cut = ofSize(3000, '');
    expect(cut).toEqual({
        view: 'cut names',
        text: expect.stringMatching(
            /^src\/a\.js\nfunction: handler0, .*handler29 … and 2970 more\n\nsrc\/b\.js\nfunction: small\n$/,
        ),
    });
    const target = openTarget({ target: targetOf({ 'a.js': '' }) });
    const many = Array.from({ length: 5000 }, (_, index) => `src/part${index % 2}/file${index}.js`);
    expect(outlineFiles(target, many, [])).toEqual({
        view: 'folders',
        text: 'src/part0/  2500 files\nsrc/part1/  2500 files\n',
    });
});

test('every name of a large file can be asked for', () => {
    const { target, env } = copyDemo();
    writeFileSync(
        join(target, 'large.js'),
        Array.from({ length: 3000 }, (_, index) => `export function handler${index}() {}\n`).join(''),
    );
    const shortened = lecture(env, 'outline', 'large.js');
    expect([shortened.stdout, shortened.stderr]).toEqual([
        expect.stringContaining('… and 2970 more'),
        expect.stringContaining('--all'),
    ]);
    const whole = lecture(env, 'outline', '--all', 'large.js');
    expect(whole.stdout).toContain('3000: export function handler2999() {}');
    expect([whole.stdout.length > MOST_CHARACTERS, whole.stderr]).toEqual([true, '']);
});

test('files in which no name was found are listed by language', () => {
    const files = Object.fromEntries(Array.from({ length: 6 }, (_, index) => [`src/run${index}.js`, 'start();\n']));
    expect(outlineOf({ ...files, 'src/a.js': 'function a() {}\n', Makefile: 'all:\n' }).text).toBe(
        'src/a.js\n1: function a() {}\n\nfiles without a name found\n  Make: 1 of 1\n    Makefile\n  JavaScript: 6 of 7\n    src/  6 files\n',
    );
});

test('generated files are named and not outlined', () => {
    const { dir, target, env } = copyDemo();
    writeFileSync(join(target, 'cart.pb.go'), 'package a\n\nfunc fromName() {}\n');
    writeFileSync(
        join(target, 'types.ts'),
        '/* eslint-disable */\n// Code generated by a tool. DO NOT EDIT.\nexport interface FromComment {}\n',
    );
    survey(course(env));
    const outline = factsOf(dir, 'outline.txt');
    expect(outline).toContain('generated files, not outlined\n  cart.pb.go\n  types.ts\n');
    expect(outline).not.toMatch(/fromName|FromComment/);
});

test('a file larger than what is read is not outlined, asked for by itself or by the survey, and is named', () => {
    const { dir, target, env } = copyDemo();
    writeFileSync(join(target, 'huge.js'), `export function inHugeFile() {}\n${'// x\n'.repeat(1 << 18)}`);
    survey(course(env));
    const { stdout } = lecture(env, 'outline', '--all', 'huge.js');
    for (const outline of [factsOf(dir, 'outline.txt'), stdout]) {
        expect(outline).toContain('files without a name found\n  JavaScript: 1 of ');
        expect(outline).toContain('    huge.js\n');
        expect(outline).not.toContain('inHugeFile');
    }
});

test('a token in a signature is left out of the outline, and a minified line is cut', () => {
    const token = `ghp_${'a1B2'.repeat(9)}`;
    const { text } = outlineOf({
        'a.js': `export const key = '${token}';\nexport const data = '${'x'.repeat(5000)}';\n`,
    });
    expect(text).not.toContain(token);
    expect(text).toContain('(left out: a GitHub token)');
    expect(text.length).toBeLessThan(600);
});

test('files of deep folders are counted for a folder above them until the list is short enough', () => {
    const files = ['a.js', 'src/b.js', 'src/one/c.js', 'src/two/d.js', 'src/two/deep/e.js'];
    expect(summarizeFolders(files, 5)).toEqual([
        './  1 file',
        'src/  1 file',
        'src/one/  1 file',
        'src/two/  1 file',
        'src/two/deep/  1 file',
    ]);
    expect(summarizeFolders(files, 3)).toEqual(['./  1 file', 'src/  4 files']);
    expect(summarizeFolders(['a/1', 'b/1', 'c/1', 'd/1'], 3)).toEqual([
        'a/  1 file',
        'b/  1 file',
        '… and 2 more folders',
    ]);
});

test('landmarks are told by the names of files, in any folder; many of a kind are given as folders', () => {
    const tests = Array.from({ length: 30 }, (_, index) => `internal/store_${index}_test.go`);
    const files = [
        'README.md',
        'design.md',
        'TODO',
        'docs/adr/0001-postgres.md',
        'study.ipynb',
        'web/package.json',
        'api/cart.proto',
        'openapi.yaml',
        '.github/workflows/ci.yml',
        'Dockerfile',
        'db/migrations/1.rb',
        'src/latest.js',
        'src/Latest.java',
        'src/CartTest.java',
        'src/designer.ts',
    ];
    expect(describeLandmarks([...files, 'top_test.go', ...tests])).toBe(
        [
            'documents\n  README.md\n  design.md\n  TODO\n  docs/adr/0001-postgres.md\n  study.ipynb\n',
            'manifests\n  web/package.json\n',
            'interfaces\n  api/cart.proto\n  openapi.yaml\n',
            'ci\n  .github/workflows/ci.yml\n',
            'containers\n  Dockerfile\n',
            'database\n  db/migrations/1.rb\n',
            'tests\n  top_test.go\n  src/  1 file\n  internal/  30 files\n',
        ].join('\n'),
    );
});

/** A log as git writes it for the survey, the commit applied last first. */
const logOf = (commits: [day: string, author: string, files: string[]][]) =>
    commits.map(([day, author, files]) => `\x01${day}\t${author}\n\n${files.join('\n')}\n`).join('');

test('the history says how often a file changed and what changes with it, by the days and not by the order of the log', () => {
    const log = logOf([
        ['2024-03-01', 'a@example.com', ['a.js', 'b.js']],
        ['2023-01-15', 'b@example.com', ['a.js', 'b.js']],
        ['2024-02-01', 'a@example.com', ['a.js', 'b.js', 'gone.js']],
        // Most of its files are gone, but it says as little about the two that are left.
        ['2024-02-02', 'a@example.com', ['a.js', 'b.js', ...Array.from({ length: 29 }, (_, index) => `${index}.js`)]],
    ]);
    expect(readHistory({ files: ['a.js', 'b.js'], git: () => log })).toEqual({
        files: [
            { source: { file: 'a.js' }, commits: 4, first: '2023-01-15', last: '2024-03-01', authors: 2 },
            { source: { file: 'b.js' }, commits: 4, first: '2023-01-15', last: '2024-03-01', authors: 2 },
        ],
        together: [{ source: { file: 'a.js' }, with: 'b.js', times: 3 }],
    });
});

test('a history longer than what is read is said to be so, and no file is given a first change', () => {
    const log = logOf(
        Array.from({ length: 3000 }, (_, index) => ['2024-03-01', 'a@example.com', index % 1000 ? [] : ['a.js']]),
    );
    expect(readHistory({ files: ['a.js'], git: () => log })?.files).toEqual([
        { source: { file: 'a.js' }, commits: 3, last: '2024-03-01', authors: 1, among: 'the newest 3000 commits' },
    ]);
});

test('a shallow clone says that its history is not whole', () => {
    const { target } = copyDemo();
    const git = (...args: string[]) =>
        execFileSync('git', ['-c', 'user.name=A', '-c', 'user.email=a@example.com', '-C', target, ...args]);
    if (!existsSync(join(target, '.git'))) git('init', '-q');
    for (const text of ['one\n', 'two\n']) {
        writeFileSync(join(target, 'src/changed.js'), text);
        git('add', '.');
        git('commit', '-qm', text);
    }
    const shallow = join(scratch(), 'shallow');
    git('clone', '-q', '--depth', '1', `file://${target}`, shallow);
    const [{ first, among }] = readHistory(openTarget({ target: shallow }))?.files ?? [];
    expect([first, among]).toEqual([undefined, 'the newest 1 commits']);
    expect(measureHistory(shallow, 'src/changed.js')).toMatchObject({ counts: expect.any(Array), whole: false });
    expect(measureHistory(target, 'src/changed.js')).toMatchObject({ whole: true });
});

test('paths are shortened to no more lines than were asked for', () => {
    const below = Array.from({ length: 6 }, (_, index) => `folder${index}/a.js`);
    for (const atTop of [0, 1, 4, 5, 6]) {
        const files = [...Array.from({ length: atTop }, (_, index) => `${index}.js`), ...below];
        const lines = shortenPaths(files, 5);
        expect(lines.length, `${atTop} at the top`).toBeLessThanOrEqual(5);
        expect(lines.at(-1)).toMatch(/folders$/);
    }
    expect(shortenPaths(['a.js', 'src/b.js', 'src/c.js', 'src/d.js'], 2)).toEqual(['a.js', 'src/  3 files']);
});

test('facts are put in place whole: two surveys at once both end well, and nobody meets half of them', async () => {
    const { dir, env } = copyDemo();
    mkdirSync(join(dir, 'facts'));
    // So many that removing them one by one would be seen.
    for (let i = 0; i < 2000; i++) writeFileSync(join(dir, 'facts', `old-${i}.txt`), '');
    const old = fileNamesIn(join(dir, 'facts'), '').join(' ');
    let areRunning = true;
    const surveys = Promise.all([1, 2].map(() => run(env, 'node', join(ROOT, 'engine/cli.ts'), 'survey')));
    void surveys.finally(() => (areRunning = false));
    const met = new Set<string>();
    while (areRunning) {
        // Between the old facts and the new ones there are none for a moment, which is not half of them.
        met.add(fileNamesIn(join(dir, 'facts'), '').join(' '));
        await setTimeout(2);
    }
    expect((await surveys).map(({ status, stdout }) => [status, stdout.includes('FAILED')])).toEqual([
        [0, false],
        [0, false],
    ]);
    const whole = 'landmarks.txt outline.txt tree.json';
    expect([...met].filter((names) => names && names !== old)).toEqual([whole]);
    expect(readdirSync(join(dir, 'facts')).join(' ')).toBe(whole);
    expect(readdirSync(dir).filter((name) => name.startsWith('.'))).toEqual([]);
});

test('what a survey that was killed left behind is removed by a later one, and that of one that runs is not', () => {
    const { dir, env } = copyDemo();
    const [left, running] = ['.facts-old', '.facts-new'].map((name) => join(dir, name));
    for (const folder of [left, running]) mkdirSync(folder);
    const longAgo = new Date(Date.now() - 2 * 60 * 60_000);
    utimesSync(left, longAgo, longAgo);
    survey(course(env));
    expect([existsSync(left), existsSync(running)]).toEqual([false, true]);
});

test('lecture outline shows the lines of what is at a path, and refuses a path with nothing to show', () => {
    const { target, env } = copyDemo();
    writeFileSync(join(target, '.env'), 'TOKEN=abc\n');
    expect(lecture(env, 'outline', './src/orders/').stdout).toMatch(
        /^src\/orders\/create\.js\n *\d+: export .*createOrder/m,
    );
    for (const path of ['.env', '../course.json', 'src/ord'])
        expect(lecture(env, 'outline', path)).toMatchObject({
            status: 1,
            stdout: '',
            stderr: `no file of the target that can be shown is at ${path}\n`,
        });
    expect(lecture(env, 'outline').status).toBe(2);
});

test.each([
    ['.env', true],
    ['.env.production', true],
    ['config/.env.local', true],
    ['.env.example', false],
    ['.env.sample', false],
    ['.env.template', false],
    ['.env.dist', false],
    ['.env-example', false],
    ['.env.example.json', false],
    ['server.key.example', false],
    // A template word inside the name of a real one makes it no template.
    ['.env.example.local', true],
    ['certs/server.sample.key', true],
    ['.env-production', true],
    ['.env_local', true],
    ['.env~', true],
    ['.envrc-work', true],
    ['.environment.ts', false],
    ['kubeconfig', true],
    ['deploy/kubeconfig.yaml', true],
    ['prod.kubeconfig', true],
    ['.kube/config', true],
    ['.vault-token', true],
    ['service-account.json', true],
    ['config/serviceAccountKey.json', true],
    ['gcp-service-account-prod.json', true],
    ['shop-firebase-adminsdk-x1.json', true],
    ['client_secret_123.apps.example.com.json', true],
    ['k8s/service-account.yaml', false],
    ['src/service-account.ts', false],
    ['src/kubeconfig.go', false],
    ['config/secrets.example.yml', false],
    ['config/secrets-example.yml', false],
    ['credentials_sample.json', false],
    ['secrets-template.yaml', false],
    ['client-secret-dist.json', false],
    ['secrets-examples-prod.yml', true],
    ['.github/workflows/secrets-scan.yml', false],
    ['.github/workflows/.env', true],
    ['.github/secrets.yml', true],
    // Kept away though it may be harmless: what a name cannot tell is not looked up in the file.
    ['locales/credentials-page.json', true],
    ['app.env.local', true],
    ['config/secrets.production.yml', true],
    ['gcp-credentials.json', true],
    ['client_secret.json', true],
    ['infra/terraform.tfvars.json', true],
    ['secrets/db_password.txt', true],
    ['secrets/db_password', true],
    ['secrets/prod/db_password', true],
    ['deploy/secrets/prod/eu/config.yml', true],
    ['.secrets/prod/token', true],
    ['secrets/prod/.password', true],
    ['secrets/prod/config.example.yml', false],
    ['src/secrets/vault/rotate.ts', false],
    ['auth.json', true],
    ['.dockercfg', true],
    ['.docker/config.json', true],
    ['keys/deploy.ppk', true],
    ['vault.kdbx', true],
    ['deploy/id_rsa_work', true],
    ['deploy/id_rsa_work.pub', true],
    ['deploy/id_rsa', true],
    ['deploy/id_ed25519.pub', true],
    ['certs/server.pem', true],
    ['certs/server.key', true],
    ['config/secrets.yml', true],
    ['credentials.json', true],
    ['.npmrc', true],
    ['prod.env', true],
    ['.envrc', true],
    ['.git-credentials', true],
    ['.pypirc', true],
    ['infra/prod.tfvars', true],
    ['infra/terraform.tfstate', true],
    ['.aws/credentials', true],
    ['credentials-prod.json', true],
    ['config/secrets-production.yml', true],
    ['secrets_live.yaml', true],
    ['aws_credentials_dev.ini', true],
    ['client-secret-prod.json', true],
    ['client-secret.json', true],
    ['credentials-prod', true],
    // Code about secrets is code.
    ['src/credentials-store.ts', false],
    ['docs/secrets-policy.md', false],
    ['src/secrets.ts', false],
    ['src/secrets.test.ts', false],
    ['src/id_rsa_parser.go', false],
    ['src/user-credentials.ts', false],
    ['docs/secrets.md', false],
    ['src/credentials.go', false],
    ['src/CredentialsProvider.java', false],
    ['app/models/secret.rb', false],
    ['src/secrets/rotate.ts', false],
    ['src/keyboard.ts', false],
    ['docs/environment.md', false],
])('%s is a secrets file: %s', (file, secret) => {
    expect(isSecret(file)).toBe(secret);
});

test('the survey cannot read a secrets file, a file outside the target, a binary file or a very large one', () => {
    const demo = copyDemo();
    writeFileSync(join(demo.target, '.env.production'), 'TOKEN=abc');
    writeFileSync(join(demo.target, 'secrets.yml'), 'token: abc');
    writeFileSync(join(demo.target, 'logo.js'), Buffer.from([0x89, 0x50, 0, 1, 2]));
    writeFileSync(join(demo.target, 'huge.js'), 'x'.repeat((1 << 20) + 1));
    symlinkSync(join(demo.dir, 'course.json'), join(demo.target, 'link.json'));
    const target = openTarget(course(demo.env));
    expect(target.files).not.toContain('.env.production');
    expect(target.files).not.toContain('secrets.yml');
    for (const file of [
        '.env.production',
        'secrets.yml',
        'logo.js',
        'huge.js',
        'link.json',
        '../course.json',
        'nowhere.js',
    ])
        expect(target.read(file), file).toBeNull();
    expect(target.read('src/carts.js')).toContain('export const carts');
    // The copy of the demo is not a git repository.
    expect(target.git('rev-parse', 'HEAD')).toBeNull();
});

test('the survey is given only what git tracks and can be read as a file of the target, and reads nothing else', () => {
    const target = scratch('tracked');
    const git = (...args: string[]) =>
        execFileSync('git', ['-C', target, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args]);
    writeFileSync(join(target, 'a.js'), 'export const a = 1;\n');
    writeFileSync(join(target, 'gone.js'), '');
    writeFileSync(join(target, '.gitignore'), 'local.txt\n');
    symlinkSync('/etc/passwd', join(target, 'outside.txt'));
    symlinkSync('nowhere.js', join(target, 'broken.js'));
    git('init', '-q');
    git('add', '.');
    // A folder that is a repository of its own is tracked as one entry, and is no file.
    git('update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},vendored`);
    mkdirSync(join(target, 'vendored'));
    git('commit', '-qm', 'first');
    rmSync(join(target, 'gone.js'));
    writeFileSync(join(target, 'local.txt'), 'kept out of git\n');
    writeFileSync(join(target, 'draft.js'), 'not added yet\n');
    const opened = openTarget({ target });
    expect(opened.files).toEqual(['.gitignore', 'a.js']);
    for (const file of ['local.txt', 'draft.js', 'outside.txt', 'broken.js', 'gone.js', 'vendored'])
        expect(opened.read(file), file).toBeNull();
    expect(opened.read('a.js')).toBe('export const a = 1;\n');
});

test('the language of a file is told by the end of its name', () => {
    expect([
        languageOf('a/b.ts'),
        languageOf('views/home.blade.php'),
        languageOf('Dockerfile'),
        languageOf('x/Makefile'),
        languageOf('.gitignore'),
        languageOf('a.unknown'),
        languageOf('mail/order.email.blade.php'),
        languageOf('api.d.ts'),
        languageOf('README.MD'),
    ]).toEqual(['TypeScript', 'Blade', 'Docker', 'Make', null, null, 'Blade', 'TypeScript', 'Markdown']);
});

test('a language of code is outlined once it has rules, and shiki colours it', () => {
    for (const ending of ['hs', 'nix', 'sol', 'zig']) {
        expect(isCode(`a.${ending}`), ending).toBe(true);
        expect(Object.keys(bundledLanguages), ending).toContain(grammarOf(`a.${ending}`));
    }
});

test('the longest ending of a name decides its grammar, whatever its case, and says whether it is code', () => {
    expect([grammarOf('a.blade.php'), grammarOf('a.php'), grammarOf('dockerfile')]).toEqual(['blade', 'php', 'docker']);
    expect([grammarOf('a.TSX'), grammarOf('a.jsx'), grammarOf('a.unknown')]).toEqual(['tsx', 'jsx', undefined]);
    expect([isCode('a.ts'), isCode('a.json'), isCode('README.md'), isCode('a.unknown')]).toEqual([
        true,
        false,
        false,
        false,
    ]);
});

test('the lines of a file are counted as an editor numbers them: an empty file has none', () => {
    const texts: Record<string, string | null> = {
        'empty.txt': '',
        'one.txt': 'one',
        'two.txt': 'one\ntwo\n',
        'logo.png': null,
    };
    const files = listFiles({ files: Object.keys(texts), read: (file) => texts[file] });
    expect(files.map(({ lines }) => lines)).toEqual([0, 1, 2, null]);
});
