import type { Source } from '../../shared/course/documents.ts';
import { type CodeMap, moduleOf } from '../../shared/course/modules.ts';
import type { CourseState } from '../../shared/course/state.ts';

type PublicMap = { map?: CodeMap | null; moduleMaps: Record<string, CodeMap>; omittedModules: string[] };

/**
 * Once a module is skipped, only parts the plan has under the same id are kept, and only what was read in their
 * files. What is said of no file cannot be told apart and stays away too, but for the summary.
 */
export function selectPublicMap({ documents: { map, programme: plan }, moduleMaps }: CourseState): PublicMap {
    if (!map) return { map, moduleMaps: {}, omittedModules: [] };
    const modules = plan?.modules ?? [];
    const isWhole = modules.every(({ depth }) => depth !== 'skip');
    const kept = modules.filter(({ depth }) => depth !== 'skip').map(({ id }) => id);
    const isModuleKept = (id = '') => isWhole || kept.includes(id);
    const isFileKept = (file: string) => isModuleKept(moduleOf(map, file)?.id);
    return {
        map: {
            ...selectStatements(map, isFileKept),
            modules: map.modules.filter(({ id }) => isModuleKept(id)).map(publicModule),
            unknown: isWhole ? map.unknown : [],
            terms: isWhole ? map.terms.map(publicTerm) : [],
        },
        moduleMaps: Object.fromEntries(
            Object.entries(moduleMaps)
                .filter(([id]) => isModuleKept(id))
                .map(([id, chapter]) => [id, selectModuleMap(chapter, isFileKept)]),
        ),
        omittedModules: map.modules.filter(({ id }) => !isModuleKept(id)).map(({ name }) => name),
    };
}

type FileFilter = (file: string) => boolean;

const selectModuleMap = (map: CodeMap, isFileKept: FileFilter): CodeMap => ({
    ...selectStatements(map, isFileKept),
    modules: map.modules.filter(({ paths }) => paths.every(isFileKept)).map(publicModule),
    unknown: map.unknown,
    terms: map.terms.map(publicTerm),
});

const selectStatements = ({ summary, entries, flows, risks }: CodeMap, isFileKept: FileFilter) => ({
    summary,
    entries: entries.filter(({ source }) => isFileKept(source.file)).map(publicEntry),
    flows: flows.filter(({ steps }) => steps.every(({ source }) => isFileKept(source.file))).map(publicFlow),
    risks: risks.filter(({ source }) => isFileKept(source.file)).map(publicStatement),
});

// Each names its fields: a new one stays private until it is put here.
const publicSource = ({ file, lines }: Source): Source => ({ file, lines });
const publicModule = ({ id, name, about, paths }: CodeMap['modules'][number]) => ({ id, name, about, paths });
const publicEntry = ({ name, about, source }: CodeMap['entries'][number]) => ({
    name,
    about,
    source: publicSource(source),
});
const publicStatement = ({ about, source }: CodeMap['risks'][number]) => ({ about, source: publicSource(source) });
const publicFlow = ({ name, steps }: CodeMap['flows'][number]) => ({ name, steps: steps.map(publicStatement) });
const publicTerm = ({ word, means }: CodeMap['terms'][number]) => ({ word, means });
