// Each command loads what it needs only when it runs: an agent starts this dozens of times a lesson.
import { Command, CommanderError } from '@commander-js/extra-typings';
import { addBuild } from './cli/commands/build.ts';
import { addCatalogue } from './cli/commands/catalogue.ts';
import { addCheck } from './cli/commands/check.ts';
import { addDoctor } from './cli/commands/doctor.ts';
import { addDocument } from './cli/commands/document.ts';
import { addExport } from './cli/commands/export.ts';
import { addGit } from './cli/commands/git.ts';
import { addNotes } from './cli/commands/notes.ts';
import { addOutline } from './cli/commands/outline.ts';
import { addPrepare } from './cli/commands/prepare.ts';
import { addQueue } from './cli/commands/queue.ts';
import { addReview } from './cli/commands/review.ts';
import { addServe } from './cli/commands/serve.ts';
import { addSite } from './cli/commands/site.ts';
import { addStills } from './cli/commands/stills.ts';
import { addSurvey } from './cli/commands/survey.ts';
import { takeCourseOption } from './cli/course.ts';
import { reasonOf, SeveralCourses } from './shared/refused.ts';

const HELP_ENDING = `
A text given as - is read from standard input, where no shell changes it or runs what is in it.
With several courses, say which one a command is for: --course <name of its folder>`;

function sayMistake(mistake: string, write: (text: string) => void): void {
    write(mistake);
    if (mistake.startsWith('error: unknown option'))
        write('A text that begins with - goes after a bare --, or through standard input.\n');
}

const program = new Command('lecture')
    .helpCommand(false)
    .exitOverride()
    .enablePositionalOptions()
    .configureOutput({ outputError: sayMistake })
    .showHelpAfterError()
    .addHelpText('afterAll', HELP_ENDING);
for (const add of [
    addCatalogue,
    addCheck,
    addDocument,
    addQueue,
    addNotes,
    addPrepare,
    addReview,
    addBuild,
    addExport,
    addSite,
    addStills,
    addGit,
    addSurvey,
    addOutline,
    addDoctor,
    addServe,
])
    add(program);

async function run(argv: string[]): Promise<void> {
    try {
        const words = takeCourseOption(argv) ?? program.error('error: --course needs the name of a course after it');
        await program.parseAsync(words, { from: 'user' });
    } catch (error) {
        if (error instanceof CommanderError) {
            process.exitCode = error.exitCode && 2;
            return;
        }
        console.error(reasonOf(error) + (error instanceof SeveralCourses ? ' with --course' : ''));
        process.exitCode = 1;
    }
}

await run(process.argv.slice(2));
