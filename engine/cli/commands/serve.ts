import { type Command, InvalidArgumentError } from '@commander-js/extra-typings';
import { openInstallation } from '../../server/course/installation.ts';
import { Refused } from '../../shared/refused.ts';

function parsePort(text: string): number {
    const port = Number(text);
    if (!/^\d+$/.test(text) || port > 65535) throw new InvalidArgumentError('It is a number up to 65535.');
    return port;
}

export function addServe(program: Command): void {
    program
        .command('serve')
        .description('the page of the courses')
        .option('--port <number>', 'where it listens', parsePort, 8600)
        .option('--host <address>', 'who can reach it', '127.0.0.1')
        .option('--dev', 'for work on the tool, a change of the page is shown at once')
        .action(async ({ port, host, dev }) => {
            const { createBuiltFront, createDevFront } = await import('../../server/http/front.ts');
            const { createPageServer } = await import('../../server/http/server.ts');
            const server = await createPageServer(openInstallation(), dev ? createDevFront : createBuiltFront);
            await new Promise<never>((_, failed) => {
                server.once('error', (error: NodeJS.ErrnoException) => {
                    server.close();
                    failed(
                        error.code === 'EADDRINUSE'
                            ? new Refused(`port ${port} is taken by another program: give another one with --port`)
                            : error,
                    );
                });
                server.listen(port, host, () => console.log(`the page listens on ${host}:${port}`));
            });
        });
}
