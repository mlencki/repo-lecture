// Built by the first that asks, and kept for the server, stills, videos and sites under a hash of the code.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { promisify } from 'node:util';
import { ENGINE } from '../paths.ts';

const BUILT_PAGES_DIR = join(tmpdir(), 'lecture-page');
const VITE = join(ENGINE, '../node_modules/.bin/vite');

export type Page = {
    version: string;
    files: Map<string, Buffer>;
};

function readFilesIn(dir: string): Map<string, Buffer> {
    const paths = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        .sort();
    return new Map(paths.map((path) => [relative(dir, path), readFileSync(path)]));
}

/** The page takes from everywhere in the engine, so all of it counts, and the packages too. */
function codeVersion(code: string): string {
    const hash = createHash('sha256').update(readFileSync(join(code, '../package-lock.json')));
    for (const [name, content] of readFilesIn(code)) hash.update(`${name}\0${content.length}\0`).update(content);
    return hash.digest('hex').slice(0, 16);
}

/** A program of its own: its memory is given back, and NODE_ENV here does not matter. */
async function compile(code: string, version: string, out: string): Promise<void> {
    // Vite refuses to build while another does; here each builds in a folder of its own, and the first to end is taken.
    const args = [
        'build',
        join(code, 'web'),
        '--bypass-lock',
        '--configLoader',
        'native',
        '--outDir',
        out,
        '--emptyOutDir',
        '--logLevel',
        'error',
    ];
    try {
        await promisify(execFile)(VITE, args, {
            env: { ...process.env, NODE_ENV: 'production', PAGE_VERSION: version },
        });
    } catch (error) {
        console.error((error as { stderr?: string }).stderr || error);
        throw new Error('The page could not be built. What the compiler says stands above.');
    }
}

export async function buildPage(code = ENGINE): Promise<Page> {
    const version = codeVersion(code);
    const dir = join(BUILT_PAGES_DIR, version);
    if (!existsSync(dir)) {
        mkdirSync(BUILT_PAGES_DIR, { recursive: true });
        const aside = mkdtempSync(join(BUILT_PAGES_DIR, '.new-'));
        try {
            await compile(code, version, aside);
            // Changed while it was built, as by an update: this page may be of neither version.
            if (codeVersion(code) !== version) return await buildPage(code);
            renameSync(aside, dir);
        } catch (error) {
            // Another program may have built the same page meanwhile.
            if (!existsSync(dir)) throw error;
        } finally {
            rmSync(aside, { recursive: true, force: true });
        }
    }
    return { version, files: readFilesIn(dir) };
}
