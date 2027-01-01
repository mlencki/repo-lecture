// The picture of every kind of scene, compared pixel by pixel before and after a change to how scenes are drawn.
// It is no part of the check: a picture may change on purpose, and then a person looks at it.
//
// The pictures lie in a folder outside the repository. Before the change, with --update-snapshots, and after it, without:
//     docker compose run --rm -v /some/folder:/pictures app npx playwright test --config tests/pictures/config.ts
// What is no longer the same lies in /pictures/changed: how it was, how it is, and the difference.
import { defineConfig } from 'playwright/test';
import usual from '../playwright.config.ts';

export default defineConfig({
    ...usual,
    testDir: '.',
    globalSetup: '../browser/served.ts',
    outputDir: '/pictures/changed',
    snapshotPathTemplate: '/pictures/before/{arg}{ext}',
    workers: 5,
    timeout: 300_000,
    // The same page drawn twice may differ in a few pixels at the edges of what moves.
    expect: { toMatchSnapshot: { threshold: 0, maxDiffPixels: 30 } },
    use: { ...usual.use, trace: 'off' },
});
