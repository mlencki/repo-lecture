// One server for all the browser tests: each adds a course of its own to this installation, so the page is built
// once and not for every test.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { emptyFolder, envOf, serve } from '../installation.ts';

export default async function served() {
    const { dir: root, remove } = emptyFolder('installed');
    mkdirSync(join(root, 'courses'));
    const { server, port } = await serve(envOf(root));
    process.env.SERVED_ROOT = root;
    process.env.SERVED_AT = `http://127.0.0.1:${port}`;
    return () => {
        server.close();
        remove();
    };
}
