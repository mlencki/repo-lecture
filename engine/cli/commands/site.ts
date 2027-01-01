import { relative } from 'node:path';
import type { Command } from '@commander-js/extra-typings';
import type { SitePreview } from '../../server/site/preview.ts';
import { many } from '../../shared/format.ts';
import { chosenCourse } from '../course.ts';

export function addSite(program: Command): void {
    program
        .command('site')
        .description('what a site of the course would show to everybody')
        .option(
            '--yes',
            'makes it: files for any web host, in site/public, to watch only, without your profile and notes',
        )
        .action(async ({ yes }) => {
            const course = chosenCourse();
            if (yes) {
                const { writeSite } = await import('../../server/site/write.ts');
                const { dir, shown } = await writeSite(course);
                printShown(shown);
                console.log(`${relative(course.dir, dir)}  ${many(shown.lessons.length, 'lesson')}`);
                return;
            }
            const { previewSite } = await import('../../server/site/preview.ts');
            printShown(previewSite(course));
            console.log('Nothing was written. With --yes the site is made, in site/public of the course.');
        });
}

function printShown(shown: SitePreview): void {
    const { lessons, staleLessons, codeFiles, pictureFiles, pathsInMap, otherPaths, omittedModules, mapSummary } =
        shown;
    for (const id of staleLessons) console.error(`warning ${id}: the code it is about has changed since it was made`);
    printPaths(
        `Whoever can open the site can read what the agent wrote about the code, and in ${many(lessons.length, 'lesson')} code of these files:`,
        [...codeFiles, ...pictureFiles],
    );
    printPaths('The map of the code says something of these:', pathsInMap);
    printPaths('The site names these too, without their code:', otherPaths);
    if (!omittedModules.length) return;
    console.log(`Left out of the map, because parts of the course were skipped: ${omittedModules.join(', ')}.`);
    if (mapSummary)
        console.log(`What the map says of the whole stays, so read whether it tells of them: "${mapSummary}"`);
}

function printPaths(heading: string, paths: string[]): void {
    if (paths.length) console.log([heading, ...paths.map((path) => `  ${path}`)].join('\n'));
}
