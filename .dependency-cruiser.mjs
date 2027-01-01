// Which folder of the engine may import from which. The tree is in docs/how-it-works.md.

/**
 * Loaded by the page and by Node: the schemas of the scenes too, and what lies beside them without React.
 * Left out for good: the list of what draws each kind, and what exercises share to draw. They run in the browser alone.
 */
const SHARED = {
    path: '^engine/(shared/|scenes/.*[.]ts$)',
    pathNot: '^engine/scenes/(index|generated/scenes|parts/exercise)[.]ts$',
};
/**
 * Loaded by the page: its own code, how scenes are drawn, and what is shared.
 * Left out for good: the settings of Vite, which Node reads to build the page.
 */
const IN_THE_BROWSER = { path: '^engine/(web|scenes|shared)/', pathNot: '^engine/web/vite[.]config[.]ts$' };
/** Allowed as a type: what the server answers at each address. */
const API_OF_THE_SERVER = '^engine/server/http/api[.]ts$';

const COMMANDS = '^engine/cli([.]ts$|/)';
/** Small, and needed before anything else: which course is meant, a path as the host has it, files and what went wrong. */
const CHEAP_FOR_COMMANDS = '^engine/server/(course/(course|installation)|host|files/[a-z]+)[.]ts$';
/** What a command does itself, because it takes long or only reads: lessons, the site, the survey, the history of the target. */
const DONE_BY_COMMANDS = '^engine/server/(lesson|site|survey|target)/';

const forbid = (name, comment, from, to) => ({ name, comment, severity: 'error', from, to });

export default {
    forbidden: [
        forbid('no-server-in-the-browser', 'The page asks the server over HTTP.', IN_THE_BROWSER, {
            path: '^engine/(server|cli)',
            pathNot: API_OF_THE_SERVER,
        }),
        forbid('only-the-type-of-the-api', 'The page takes from the server what it answers, and no code.', IN_THE_BROWSER, {
            path: API_OF_THE_SERVER,
            dependencyTypesNot: ['type-only'],
        }),
        forbid('no-node-in-the-browser', 'A browser has no modules of Node.', IN_THE_BROWSER, {
            dependencyTypes: ['core'],
        }),
        forbid('shared-runs-anywhere', 'What is shared neither draws nor knows the page.', SHARED, {
            path: '^engine/web/|^engine/scenes/(index|generated/scenes)[.]ts$|[.]tsx$',
        }),
        forbid('shared-packages', 'What is shared takes only packages that run anywhere.', SHARED, {
            path: 'node_modules/',
            pathNot: 'node_modules/(@types/)?(zod|@dagrejs/dagre|d3-ease)/',
            dependencyTypesNot: ['type-only'],
        }),
        forbid(
            'no-page-in-the-server',
            'The server knows the page as files, never as code.',
            { path: '^engine/server/' },
            { path: '^engine/(web|cli)|^engine/scenes/(index|generated/scenes)[.]ts$|[.]tsx$' },
        ),
        forbid(
            'commands-ask-the-server',
            'The running server alone writes the queue, the notes and the documents: ask it through cli/client.ts.',
            { path: COMMANDS },
            {
                path: '^engine/(server|web|scenes)/',
                pathNot: [
                    CHEAP_FOR_COMMANDS,
                    DONE_BY_COMMANDS,
                    // For `catalogue`: the kinds of scene, and which of them a course turned off.
                    '^engine/scenes/catalogue[.]ts$',
                    '^engine/server/course/documents[.]ts$',
                    // For `serve`, which is the server.
                    '^engine/server/http/(front|server)[.]ts$',
                ],
                dependencyTypesNot: ['type-only'],
            },
        ),
        forbid(
            'documents-only-for-the-catalogue',
            'A document is read and written through the server.',
            { path: COMMANDS, pathNot: '^engine/cli/commands/catalogue[.]ts$' },
            { path: '^engine/server/course/documents[.]ts$', dependencyTypesNot: ['type-only'] },
        ),
        forbid(
            'server-only-for-serve',
            'A command asks the server that runs, and starts none.',
            { path: COMMANDS, pathNot: '^engine/cli/commands/serve[.]ts$' },
            { path: '^engine/server/http/', dependencyTypesNot: ['type-only'] },
        ),
        forbid(
            'commands-load-late',
            'Every start of `lecture` loads every command: what is large is imported where the command runs.',
            { path: COMMANDS },
            {
                path: '^engine/(server|scenes)/',
                pathNot: CHEAP_FOR_COMMANDS,
                dynamic: false,
                dependencyTypesNot: ['type-only'],
            },
        ),
        forbid(
            'target-stands-alone',
            'What reads the target safely is easier to trust when it needs little else.',
            { path: '^engine/server/target/' },
            { path: '^engine/', pathNot: '^engine/(server/(target/|files/cache[.]ts$)|shared/refused[.]ts$)' },
        ),
        forbid(
            'no-circle',
            'Two files that need each other have a third in them. Types alone may go round.',
            {},
            { circular: true, viaOnly: { dependencyTypesNot: ['type-only'] } },
        ),
    ],
    options: {
        doNotFollow: { path: 'node_modules' },
        tsPreCompilationDeps: true,
        tsConfig: { fileName: 'tsconfig.json' },
    },
};
