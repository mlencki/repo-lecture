import type { Command } from '@commander-js/extra-typings';
import { agentApi, readAnswer } from '../client.ts';
import { readGivenText } from '../given-text.ts';
import { printJson } from '../print.ts';

export function addNotes(program: Command): void {
    const command = program
        .command('notes')
        .description('what the viewer wrote down while watching')
        .option('--json', 'printed as JSON')
        .enablePositionalOptions()
        .action(async ({ json }) => {
            const notes = await readAnswer(agentApi().notes.$get());
            if (json) printJson(notes);
            else
                for (const { id, kind, lesson, answer, text } of notes)
                    console.log([id, kind, lesson, answer ? 'answered' : '', text].join('  '));
        })
        .hook('preSubcommand', (command) => {
            if (command.opts().json) command.error('error: --json is for the list of notes');
        });

    command
        .command('answer')
        .description('answers a question of the viewer')
        .argument('<id>')
        .argument('<text>')
        .action(async (note, text) => {
            printJson(
                await readAnswer(agentApi().notes.answer.$put({ json: { note, text: await readGivenText(text) } })),
            );
        });
}
