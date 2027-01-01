import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { isCode } from '../../shared/languages.ts';
import { reasonOf } from '../../shared/refused.ts';
import type { Course } from '../course/course.ts';
import { createId } from '../files/ids.ts';
import { withCourseLock } from '../files/lock.ts';
import { writeFileAtomically } from '../files/write.ts';
import { outlineRules } from './ast-grep.ts';
import { shortenPaths } from './folders.ts';
import { readHistory } from './history.ts';
import { describeLandmarks, isGenerated, isTest, isVendored } from './landmarks.ts';
import { openTarget, type Target } from './open-target.ts';
import { type Outline, outlineFiles } from './outline.ts';
import { listFiles } from './tree.ts';

const MOST_GENERATED_PATHS = 10;
const UNFINISHED = '.facts-';
const LEFT_BEHIND_AFTER_MS = 60 * 60_000;

type Facts = { text?: string; summary: string };
export type Outcome = { file: string; summary?: string; error?: string };

const FACTS: Record<string, (target: Target, course: Course) => Facts> = {
    'tree.json': treeFacts,
    'git.json': gitFacts,
    'landmarks.txt': landmarkFacts,
    'outline.txt': outlineFacts,
};

/** One kind of facts that fails does not stop the others. */
export function survey(course: Course): Outcome[] {
    // Old facts go first: they must not outlive a target that can no longer be opened.
    withCourseLock(course.dir, () => {
        removeFacts(course);
        mkdirSync(course.factsDir);
    });
    const target = openTarget(course);
    removeLeftFacts(course);
    // Nobody meets half of the facts, and two surveys at once do not write into one folder.
    const aside = join(course.dir, `${UNFINISHED}${createId()}`);
    mkdirSync(aside);
    try {
        const outcomes = writeFacts(course, target, aside);
        withCourseLock(course.dir, () => {
            removeFacts(course);
            renameSync(aside, course.factsDir);
        });
        return outcomes;
    } finally {
        rmSync(aside, { recursive: true, force: true });
    }
}

/** The folder goes in one step, because its files are removed one after another. */
function removeFacts({ dir, factsDir }: Course): void {
    if (!existsSync(factsDir)) return;
    const old = join(dir, `${UNFINISHED}${createId()}`);
    renameSync(factsDir, old);
    rmSync(old, { recursive: true, force: true });
}

/** A survey that was killed could not remove its own; one that runs now is younger than this. */
function removeLeftFacts({ dir }: Course): void {
    for (const name of readdirSync(dir).filter((each) => each.startsWith(UNFINISHED))) {
        const changedAtMs = statSync(join(dir, name), { throwIfNoEntry: false })?.mtimeMs ?? Date.now();
        if (Date.now() - changedAtMs > LEFT_BEHIND_AFTER_MS) rmSync(join(dir, name), { recursive: true, force: true });
    }
}

const writeFacts = (course: Course, target: Target, dir: string): Outcome[] =>
    Object.entries(FACTS).map(([file, find]) => {
        try {
            const { text, summary } = find(target, course);
            if (text !== undefined) writeFileAtomically(join(dir, file), text);
            return { file, summary };
        } catch (error) {
            return { file, error: reasonOf(error) };
        }
    });

export function retiredProbes(course: Pick<Course, 'dir'>): string[] {
    const folder = join(course.dir, 'probes');
    if (!existsSync(folder)) return [];
    return readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.(ts|scm)$/.test(file))
        .map((file) => `probes/${file}`)
        .sort();
}

function treeFacts(target: Target): Facts {
    const files = listFiles(target);
    return { text: factLines({ files }), summary: `${files.length} files` };
}

function gitFacts(target: Target): Facts {
    const history = readHistory(target);
    if (!history) return { summary: 'not written: the target has no history' };
    return {
        text: factLines(history),
        summary: `${history.files.length} files that changed, ${history.together.length} pairs that change together`,
    };
}

function landmarkFacts(target: Target): Facts {
    return {
        text: describeLandmarks(target.files.filter((file) => !isVendored(file))),
        summary: 'documents, manifests, tests and other files to know, by their names',
    };
}

function outlineFacts(target: Target, course: Course): Facts {
    const code = target.files.filter((file) => isCode(file) && !isTest(file) && !isVendored(file));
    const generated = new Set(code.filter((file) => isGenerated(file, target.read)));
    const written = code.filter((file) => !generated.has(file));
    const { view, text } = outlineFiles(target, written, outlineRules(course));
    return { text: [text, ...describeGenerated([...generated])].join('\n'), summary: OUTLINE_SUMMARIES[view] };
}

const OUTLINE_SUMMARIES: Record<Outline['view'], string> = {
    digest: 'what the code defines, with lines and members, without tests',
    names: 'the names the code defines, without members and tests: lecture outline <path> shows a file or folder closer',
    'cut names':
        'names the code defines, without tests; long lists are cut and say so: lecture outline <path> shows a file or folder closer',
    folders: 'too much code for one list, so only its folders: lecture outline <folder> says what is in one',
};

function describeGenerated(files: string[]): string[] {
    if (!files.length) return [];
    return [
        [
            'generated files, not outlined',
            ...shortenPaths(files, MOST_GENERATED_PATHS).map((path) => `  ${path}`),
            '',
        ].join('\n'),
    ];
}

function factLines(lists: Record<string, object[]>): string {
    const written = Object.entries(lists).map(
        ([name, facts]) => `${JSON.stringify(name)}: [\n${facts.map((fact) => JSON.stringify(fact)).join(',\n')}\n]`,
    );
    return `{\n${written.join(',\n')}\n}\n`;
}
