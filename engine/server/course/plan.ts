// Kept are the plans an agent wrote and those it wrote over, for the viewer to go back to.

import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DOCUMENTS, type Plan } from '../../shared/course/documents.ts';
import { Refused } from '../../shared/refused.ts';
import { toCurrentFormat } from '../../shared/stored.ts';
import { withCourseLock } from '../files/lock.ts';
import { readJson, versionNumbersIn } from '../files/read.ts';
import { writeFileAtomically } from '../files/write.ts';
import { parseOrRefuse } from '../parse.ts';
import type { Course } from './course.ts';
import { documentRevision, readDocument, readReadableDocument, replaceDocument } from './documents.ts';
import { removeObsoleteRequests } from './queue/cancel.ts';

type PlanModule = Plan['modules'][number];

const planFile = (course: Course) => join(course.dir, DOCUMENTS.programme.file);
const keptPlansDir = (course: Course) => join(course.dir, 'versions', 'programme');
const keptPlanFile = (course: Course, version: number) => join(keptPlansDir(course), `${version}.json`);

export const keptPlans = (course: Course): number[] => versionNumbersIn(keptPlansDir(course), '.json');

/** The newest kept plan follows what the viewer skips: going back to it gives what they had. */
export function skipModule(course: Course, { module: id, skipped }: { module: string; skipped: boolean }): void {
    withCourseLock(course.dir, () => {
        const plan = readDocument(course, 'programme');
        if (!plan?.modules.some((module) => module.id === id))
            throw new Refused(`there is no module ${id} in the plan`);
        const modules = plan.modules.map((module) => (module.id === id ? withSkipped(module, skipped) : module));
        writePlan(course, documentRevision(course, 'programme'), { ...plan, modules });
        const newest = keptPlans(course).at(-1);
        if (newest) writeFileAtomically(keptPlanFile(course, newest), readFileSync(planFile(course), 'utf8'));
    });
}

/** A module that is skipped keeps the depth it had, and is included again with that. */
function withSkipped(module: PlanModule, isSkipped: boolean): PlanModule {
    if (isSkipped === (module.depth === 'skip')) return module;
    if (isSkipped) return { ...module, depth: 'skip', was: module.depth };
    const { was = 'normal', ...rest } = module;
    return { ...rest, depth: was };
}

export function rewritePlan(course: Course, revision: string, plan: unknown): string {
    return withCourseLock(course.dir, () => {
        const keptBefore = keepPlan(course);
        try {
            const written = writePlan(course, revision, plan);
            keepPlan(course);
            return written;
        } catch (error) {
            // A plan that was refused replaced nothing.
            if (keptBefore) rmSync(keptBefore);
            throw error;
        }
    });
}

function writePlan(course: Course, revision: string, plan: unknown): string {
    const written = replaceDocument(course, 'programme', revision, plan);
    removeObsoleteRequests(course);
    return written;
}

/** Undefined when the newest kept plan is the same. */
function keepPlan(course: Course): string | undefined {
    // One that cannot be read is nothing to go back to.
    if (!readReadableDocument(course, 'programme')) return undefined;
    const text = readFileSync(planFile(course), 'utf8');
    const newest = keptPlans(course).at(-1) ?? 0;
    if (newest && readFileSync(keptPlanFile(course, newest), 'utf8') === text) return undefined;
    const file = keptPlanFile(course, newest + 1);
    mkdirSync(keptPlansDir(course), { recursive: true });
    writeFileAtomically(file, text);
    return file;
}

/** Answers the number of the newest kept plan after that. */
export function restoreKeptPlan(course: Course, version: number): number {
    if (!keptPlans(course).includes(version)) throw new Refused(`there is no version ${version} of the plan`);
    const plan = readKeptPlan(course, version);
    rewritePlan(course, documentRevision(course, 'programme'), plan);
    return keptPlans(course).at(-1) ?? version;
}

function readKeptPlan(course: Course, version: number): Plan {
    const name = `version ${version} of the plan`;
    const stored = toCurrentFormat('programme', readJson(keptPlanFile(course, version), name), `${name}: `);
    return parseOrRefuse(DOCUMENTS.programme.schema, stored, `${name}: `);
}
