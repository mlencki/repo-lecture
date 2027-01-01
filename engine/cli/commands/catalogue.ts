import type { Command } from '@commander-js/extra-typings';
import { openInstallation } from '../../server/course/installation.ts';
import { chosenCourse } from '../course.ts';

async function readDisabledScenes(): Promise<string[]> {
    if (!openInstallation().ids().length) return [];
    const { readDocument } = await import('../../server/course/documents.ts');
    return readDocument(chosenCourse(), 'course')?.without ?? [];
}

export function addCatalogue(program: Command): void {
    program
        .command('catalogue')
        .description('the kinds of scene you chose, whole, with an example of each; every kind when you name none')
        .argument('[kind...]')
        .option('--index', 'every kind and the question it answers, a line each')
        .option('--all', 'docs/scenes.md: every kind, with its picture, also those the course turned off')
        .action(async (kinds, { index, all }, command) => {
            if (index && kinds.length) command.error('error: --index is of every kind: name none with it');
            const { catalogue, catalogueIndex, catalogueOf, illustratedCatalogue } = await import(
                '../../scenes/catalogue.ts'
            );
            const without = all ? [] : await readDisabledScenes();
            if (all && !index && !kinds.length) process.stdout.write(illustratedCatalogue());
            else if (index) process.stdout.write(catalogueIndex(without));
            else process.stdout.write(kinds.length ? catalogueOf(kinds, without) : catalogue(without));
        });
}
