import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const all = 'tests/*.test.ts';
/** What speaks, opens a browser or measures how long a reading takes: these files run one after another, with nothing beside them. */
const alone = ['export', 'generated', 'hostile-targets', 'secrets', 'spoken', 'stills', 'voice'].map(
    (name) => `tests/${name}.test.ts`,
);

export default defineConfig({
    root: resolve(import.meta.dirname, '..'),
    // The application folder in the container is not writable, so nothing is cached on disk.
    cacheDir: '/tmp/vitest',
    test: {
        fsModuleCache: false,
        // For what hangs: a test that starts the command twenty times is only slow when other work fills the processors.
        testTimeout: 120_000,
        projects: [
            {
                extends: true,
                test: { name: 'files', include: [all], exclude: alone, maxWorkers: 4, sequence: { groupOrder: 1 } },
            },
            {
                extends: true,
                test: { name: 'alone', include: alone, fileParallelism: false, sequence: { groupOrder: 2 } },
            },
        ],
    },
});
