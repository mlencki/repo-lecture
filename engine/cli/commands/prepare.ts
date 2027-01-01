import type { Command } from '@commander-js/extra-typings';
import { chosenCourse } from '../course.ts';
import { printEach } from '../print.ts';

export function addPrepare(program: Command): void {
    program
        .command('prepare')
        .description('makes the draft of a lesson, which only you see')
        .argument('<id...>')
        .action(async (ids) => {
            const { prepareDraft } = await import('../../server/lesson/prepare.ts');
            const { describeDraftLength } = await import('../../server/lesson/length.ts');
            const course = chosenCourse();
            await printEach(
                ids,
                async (id) => `${id}  ${describeDraftLength(course, id, await prepareDraft(course, id))}`,
            );
        });
}
