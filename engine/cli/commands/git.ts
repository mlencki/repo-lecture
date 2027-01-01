import type { Command } from '@commander-js/extra-typings';
import { chosenCourse } from '../course.ts';

/** Where a commit or one of its changes begins: a key whose end is not shown must not swallow what follows. */
const START_OF_CHANGE = /^(?=[ |*\\/]*(?:@@ |diff --|commit [0-9a-f]))/m;

export function addGit(program: Command): void {
    program
        .command('git')
        .description('the history of the target; the only way to read it')
        .helpCommand(false)
        .enablePositionalOptions()
        .command('log')
        .description(
            'the history of the target, read so that nothing its git settings name is run; files after --; the common options, with their values written on: -n5, -S<text>, --since=<date>',
        )
        .argument('[options...]')
        // Every word is for git, also one that looks like an option of this command.
        .helpOption(false)
        .allowUnknownOption()
        .passThroughOptions()
        .action(async (_options, _none, { args }) => {
            const { askGit } = await import('../../server/target/git.ts');
            const { leaveOutSecrets } = await import('../../server/target/secrets.ts');
            const { printed, failed } = askGit(chosenCourse().target, ['log', ...args]);
            if (failed === undefined) {
                process.stdout.write(printed.split(START_OF_CHANGE).map(leaveOutSecrets).join(''));
                return;
            }
            console.error(`git could not read the history of the target: ${failed}`);
            process.exitCode = 1;
        });
}
