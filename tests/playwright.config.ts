import { defineConfig } from 'playwright/test';

export default defineConfig({
    testDir: 'browser',
    testMatch: '*.spec.ts',
    globalSetup: './browser/served.ts',
    // The application folder in the container is not writable.
    outputDir: '/tmp/playwright',
    fullyParallel: true,
    workers: 4,
    forbidOnly: true,
    reporter: 'list',
    // The longest, over every view and every scene, takes half of this when other work fills the processors.
    timeout: 60_000,
    expect: { timeout: 10_000 },
    use: {
        viewport: { width: 1280, height: 900 },
        // The container is the boundary around the browser; its own sandbox needs rights the container does not give.
        launchOptions: { chromiumSandbox: false },
        trace: 'retain-on-failure',
    },
});
