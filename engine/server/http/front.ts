import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { extname, join } from 'node:path';
import { ENGINE } from '../paths.ts';
import { buildPage, type Page } from './build-page.ts';
import { isFromThisComputer } from './gate.ts';
import type { Handler } from './send.ts';

export type Front = {
    version: string;
    allows?: { styles: string; workers: string };
    answer: Handler;
};
export type MakeFront = (server: Server) => Front | Promise<Front>;

const CONTENT_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.md': 'text/plain; charset=utf-8',
};

export const createFront = ({ version, files }: Page): Front => ({
    version,
    answer(_request, response, { pathname }) {
        const name = pathname === '/' ? 'index.html' : pathname.slice(1);
        const content = files.get(name);
        if (!content) return false;
        response.writeHead(200, {
            'content-type': CONTENT_TYPES[extname(name)] ?? 'application/octet-stream',
            'content-length': content.length,
            // The name of an asset has a hash of what is in it.
            'cache-control': name.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-store',
        });
        response.end(content);
        return true;
    },
});

export const createBuiltFront: MakeFront = async () => createFront(await buildPage());

export const createDevFront: MakeFront = async (server) => {
    const { createServer } = await import('vite');
    // Vite listens on this server for the socket of an open page: the gate stands before it too.
    server.on('upgrade', (request, socket) => {
        if (!isFromThisComputer(request)) socket.destroy();
    });
    // Vite puts styles into the page by its script, under this word, and waits in a worker for a server that is started anew.
    const nonce = randomBytes(16).toString('base64');
    const root = join(ENGINE, 'web');
    const vite = await createServer({
        root,
        configFile: join(root, 'vite.config.ts'),
        configLoader: 'native',
        appType: 'custom',
        logLevel: 'warn',
        html: { cspNonce: nonce },
        // Changes reach an open page over this same server.
        server: { middlewareMode: true, hmr: { server }, fs: { strict: true, allow: [ENGINE] } },
    });
    server.on('close', () => void vite.close());
    return {
        version: '',
        allows: { styles: `'nonce-${nonce}'`, workers: 'blob:' },
        async answer(request, response, { pathname }) {
            if (pathname === '/') {
                const html = await vite.transformIndexHtml('/', readFileSync(join(root, 'index.html'), 'utf8'));
                response
                    .writeHead(200, { 'content-type': CONTENT_TYPES['.html'], 'cache-control': 'no-store' })
                    .end(html);
                return true;
            }
            return new Promise((done) => {
                response.once('close', () => done(true));
                vite.middlewares(request, response, () => done(false));
            });
        },
    };
};
