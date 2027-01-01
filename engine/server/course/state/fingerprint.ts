import { existsSync, readdirSync, readFileSync, type Stats, statSync } from 'node:fs';
import { join } from 'node:path';
import { DOCUMENTS } from '../../../shared/course/documents.ts';
import { REQUEST_STATES } from '../../../shared/course/requests.ts';
import { readFolder } from '../../files/read.ts';
import { readFilmSummary } from '../../lesson/published-film.ts';
import { publishedVersion } from '../../lesson/versions.ts';
import type { Course } from '../course.ts';
import { updateNoticeFile } from '../installation.ts';
import { agentLastSeenMs } from '../queue/agent-presence.ts';
import { readOpenRequests } from '../queue/request-files.ts';
import { describeAgent } from './agent-state.ts';

const FOLDERS = [
    'lessons',
    'notes',
    'facts',
    'map',
    'versions/programme',
    ...REQUEST_STATES.filter((state) => state !== 'working').map((state) => `queue/${state}`),
];

export function courseFingerprint(course: Course): string {
    const films = lessonsWithVersions(course).map((id) => describeFilm(course, id));
    const citedFiles = [...new Set(films.flatMap(({ cited }) => cited))].sort();
    return [
        ...Object.values(DOCUMENTS).flatMap(({ file }) => describeFile(join(course.dir, file))),
        ...FOLDERS.flatMap((folder) => describeFolder(join(course.dir, folder))),
        ...describeWorkingRequests(join(course.dir, 'queue/working')),
        ...describeFile(updateNoticeFile(course)),
        ...films.flatMap(({ published }) => published),
        // A lesson goes stale when these change.
        ...citedFiles.flatMap((file) => describeFile(join(course.target, file))),
        describeAgentBriefly(course),
    ].join('|');
}

// Another process may rename a file away after it was listed.
const statIfThere = (path: string): Stats | undefined => statSync(path, { throwIfNoEntry: false });

function describeFile(path: string): string[] {
    const stats = statIfThere(path);
    return stats && !stats.isDirectory() ? [`${path}:${stats.size}:${stats.mtimeMs}`] : [];
}

function describeFolder(path: string): string[] {
    if (!statIfThere(path)?.isDirectory()) return describeFile(path);
    return readdirSync(path)
        .sort()
        .flatMap((name) => describeFile(join(path, name)));
}

/** Every sign of life of the agent changes the time of these and nothing the page shows. */
function describeWorkingRequests(folder: string): string[] {
    if (!statIfThere(folder)?.isDirectory()) return describeFile(folder);
    return readdirSync(folder)
        .filter((name) => name.endsWith('.json'))
        .sort()
        .map((name) => `${name}:${readFileSync(join(folder, name), 'utf8')}`);
}

function lessonsWithVersions(course: Course): string[] {
    const dir = join(course.dir, 'versions');
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map(({ name }) => name)
        .sort();
}

function describeFilm(course: Course, id: string): { published: string[]; cited: string[] } {
    const version = publishedVersion(course, id);
    return {
        published: version ? [`${version.dir}:${version.madeAtMs}`] : [],
        cited: (readFilmSummary(course, id)?.cited ?? []).map(({ file }) => file),
    };
}

/** Leaves out the time of the last sign, which would change every second. */
function describeAgentBriefly(course: Course): string {
    const { items: queue } = readFolder('queue', () => readOpenRequests(course));
    const { is, on } = describeAgent(queue, agentLastSeenMs(course));
    return `agent:${is}:${on?.id}:${is === 'quiet' ? on?.quiet : ''}`;
}
