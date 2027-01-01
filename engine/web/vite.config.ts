// How the page is put together: ahead for whoever watches (engine/server/http/build-page.ts), or on request while the tool is
// worked on (`lecture serve --dev`).
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [tailwindcss()],
    // Every address is relative: the same files are the site of a course, which may lie in any folder of a host.
    base: './',
    // The application folder is read only in the container.
    cacheDir: '/tmp/vite',
    define: { PAGE_VERSION: JSON.stringify(process.env.PAGE_VERSION ?? '') },
    build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, license: { fileName: 'licences/packages.md' } },
});
