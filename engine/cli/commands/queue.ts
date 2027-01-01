import type { Command } from '@commander-js/extra-typings';
import { Refused } from '../../shared/refused.ts';
import { agentApi, readAnswer } from '../client.ts';
import { readGivenText } from '../given-text.ts';
import { printJson } from '../print.ts';

/** `lecture` on the host then runs `queue wait --forever` again. */
const EXIT_CODE_NOTHING_YET = 75;

/** An empty ticket is one that got lost on the way. */
const requireWord = (action: string) => (word: string) => {
    if (!word) throw new Refused(`a word after queue ${action} is empty: a ticket is what queue take printed`);
    return word;
};

async function printRequests({ json }: { json?: true }): Promise<void> {
    const { requests, broken } = await readAnswer(agentApi().queue.$get());
    if (json) printJson(requests);
    else
        for (const { state, id, kind, lesson, module, note, comment, question, reason } of requests) {
            const words = [state, id, kind, lesson ?? module ?? note ?? '', reason ?? question ?? comment ?? ''];
            console.log(words.join('  ').trimEnd());
        }
    // Apart from the requests, where no reader takes it for one.
    for (const file of broken) console.error(`${file} is not a request`);
}

export function addQueue(program: Command): void {
    const queue = program
        .command('queue')
        .description('what is to be done and how far it is')
        .option('--json', 'printed as JSON')
        .enablePositionalOptions()
        .action(printRequests)
        // An option the next word has no use for would be dropped without a word.
        .hook('preSubcommand', (command) => {
            if (command.opts().json) command.error('error: --json is for the list of requests');
        });

    addTakingCommands(queue);
    addTicketCommands(queue);
    addRequestingCommands(queue);
}

function addTakingCommands(queue: Command): void {
    queue
        .command('wait')
        .description('waits up to 100 seconds until something can be taken; takes nothing')
        .option('--forever', 'run from the host: until there is something')
        .action(async ({ forever }) => {
            const { found } = await readAnswer(agentApi().queue.wait.$post());
            if (!found && forever) process.exitCode = EXIT_CODE_NOTHING_YET;
            else
                console.log(
                    found ? 'something is waiting: take it with queue take' : 'nothing yet: run queue wait again',
                );
        });

    queue
        .command('take')
        .description('takes the next request and prints it with your ticket for it')
        .action(async () => {
            const { taken } = await readAnswer(agentApi().queue.take.$post());
            if (taken) printJson(taken);
            else console.log('nothing is waiting: go on with queue wait');
        });
}

function addTicketCommands(queue: Command): void {
    queue
        .command('say')
        .description('what you are doing for it now, in a line the viewer sees')
        .argument('<ticket>', '', requireWord('say'))
        .argument('<text>', '', requireWord('say'))
        .action(async (ticket, text) => {
            await readAnswer(agentApi().queue.say.$post({ json: { ticket, text: await readGivenText(text) } }));
        });

    queue
        .command('ask')
        .description('asks the viewer on the page; the request comes back with the answer')
        .argument('<ticket>', '', requireWord('ask'))
        .argument('<text>', '', requireWord('ask'))
        .action(async (ticket, text) => {
            await readAnswer(agentApi().queue.ask.$post({ json: { ticket, text: await readGivenText(text) } }));
            console.log('asked on the page: this request comes back with the answer. Go on with queue take');
        });

    queue
        .command('done')
        .description('closes a request whose result is there')
        .argument('<ticket>', '', requireWord('done'))
        .action(async (ticket) => {
            await readAnswer(agentApi().queue.done.$post({ json: { ticket } }));
            console.log('closed. Go on with queue take');
        });

    queue
        .command('fail')
        .description('closes a request that cannot be done, with the reason')
        .argument('<ticket>', '', requireWord('fail'))
        .requiredOption('--reason <text>')
        .action(async (ticket, { reason }, command) => {
            if (!reason) command.error('error: the reason is empty');
            await readAnswer(agentApi().queue.fail.$post({ json: { ticket, text: await readGivenText(reason) } }));
            console.log('closed. Go on with queue take');
        });
}

function addRequestingCommands(queue: Command): void {
    queue
        .command('begin')
        .description('asks for what a new course needs next: the map, then the plan')
        .action(async () => {
            await readAnswer(agentApi().queue.begin.$post());
        });

    queue
        .command('add')
        .description('asks for something yourself, when the viewer told you in your window')
        .argument('<kind>', '', requireWord('add'))
        .option('--module <m>', 'the module it is about')
        .option('--lesson <l>', 'the lesson it is about')
        .option('--comment <text>', 'what the viewer said of it')
        .action(async (kind, { comment, ...about }) => {
            const words = comment === undefined ? undefined : await readGivenText(comment);
            printJson(await readAnswer(agentApi().queue.$post({ json: { kind, ...about, comment: words } })));
        });
}
