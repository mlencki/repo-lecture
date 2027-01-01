import type { Command } from '@commander-js/extra-typings';
import { agentApi, readAnswer } from '../client.ts';
import { chosenCourse } from '../course.ts';
import { printEach } from '../print.ts';

export function addBuild(program: Command): void {
    program
        .command('build')
        .description('speaks a lesson and gives it to the viewer; what was spoken once is kept')
        .argument('[id...]')
        .option('--ticket <t>', 'yours for the request, when the viewer asked for the lesson')
        .option('--voice <name>', 'the voice for a lesson that names none')
        .option('--all', 'every lesson of the course')
        .option('--silent', 'gives it to the viewer without a voice')
        .action(async (named, { ticket, all, ...options }, command) => {
            if (all && (named.length || ticket)) command.error('error: --all goes with no id and no ticket');
            if (!all && !named.length) command.error('error: name a lesson, or give --all');
            if (ticket && named.length > 1) command.error('error: a ticket is for one lesson');
            const { buildRequestedLesson } = await import('../../server/lesson/build-requested.ts');
            const { describeLength } = await import('../../server/lesson/length.ts');
            const { lessonIds } = await import('../../server/lesson/read-lessons.ts');
            const course = chosenCourse();
            const ids = all ? lessonIds(course) : named;
            if (!ids.length) throw new Error('there are no lessons in this course yet');
            const keepAlive = ticket ? () => readAnswer(agentApi().queue.alive.$post({ json: { ticket } })) : undefined;
            await printEach(ids, async (id) => {
                const { film, version, reviewed } = await buildRequestedLesson(course, id, { ...options, keepAlive });
                const lacks = `${film.narrated ? '' : ', without a voice'}${reviewed ? '' : ', not reviewed'}`;
                return `${id}  version ${version}, ${describeLength(course, id, film)}${lacks}`;
            });
        });
}
