import { relative } from 'node:path';
import type { Command } from '@commander-js/extra-typings';
import { onHost } from '../../server/host.ts';
import { chosenCourse } from '../course.ts';

export function addStills(program: Command): void {
    program
        .command('stills')
        .description(
            'the draft in pictures, every segment and every moment something changed in it, on sheets; and what is cut on any of them',
        )
        .argument('<id>')
        .option('--theme <name>', 'the colours of the page')
        .action(async (id, { theme }) => {
            const { describeDraftLength } = await import('../../server/lesson/length.ts');
            const { prepareDraft } = await import('../../server/lesson/prepare.ts');
            const { takeStills } = await import('../../server/lesson/stills.ts');
            const course = chosenCourse();
            // A picture of an older text would be looked at and found right.
            console.log(`${id}  ${describeDraftLength(course, id, await prepareDraft(course, id))}`);
            const { taken, sheets } = await takeStills(course, id, theme);
            const path = (file: string) => onHost(`courses/${course.id}/${relative(course.dir, file)}`);
            for (const sheet of sheets) console.log(path(sheet));
            console.log(`each larger, by its name on the sheet: ${path(taken[0].endPicture)}`);
            const cuts = taken.flatMap(({ segmentNumber, cutElements }) =>
                cutElements.map((piece) => `CUT segment ${segmentNumber}  ${piece}`),
            );
            for (const cut of cuts) console.log(cut);
            if (cuts.length) process.exitCode = 1;
        });
}
