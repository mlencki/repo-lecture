import { Argument, type Command } from '@commander-js/extra-typings';
import type { DocumentName } from '../../shared/course/documents.ts';
import { agentApi, readAnswer } from '../client.ts';
import { printJson } from '../print.ts';

const DOCUMENT_NAMES = ['course', 'profile', 'map', 'programme', 'progress'] as const satisfies DocumentName[];

export function addDocument(program: Command): void {
    program
        .command('document')
        .description(
            'prints a document of the course and its version; with a file, writes it on top of the version that was read',
        )
        .addArgument(new Argument('<name>', 'which document').choices(DOCUMENT_NAMES))
        .argument('[file]', 'as the container sees it: /app/courses/<course>/new.json')
        .option('--version <v>', 'what was printed with the document that was changed')
        .action(async (name, file, { version }, command) => {
            if ((file === undefined) !== (version === undefined))
                command.error('error: a file and --version go together');
            const document = agentApi().documents[':name'];
            const param = { name };
            if (file === undefined || version === undefined) {
                printJson(await readAnswer(document.$get({ param })));
                return;
            }
            const { readJson } = await import('../../server/files/read.ts');
            const value = readJson(file, file);
            console.log(JSON.stringify(await readAnswer(document.$put({ param, json: { version, value } }))));
        });
}
