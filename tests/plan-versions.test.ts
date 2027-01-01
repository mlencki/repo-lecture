import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { documentRevision } from '../engine/server/course/documents.ts';
import { keptPlans, restoreKeptPlan, rewritePlan } from '../engine/server/course/plan.ts';
import { readCourseState } from '../engine/server/course/state/course-state.ts';
import { agentOf, copyDemo, course, served } from './helpers.ts';

function demo() {
    const copy = copyDemo();
    const c = course(copy.env);
    const file = join(copy.dir, 'programme.json');
    const read = () => JSON.parse(readFileSync(file, 'utf8'));
    return { ...copy, c, file, read };
}

test('when the agent rewrites the plan, the plan from before and the new one are both kept; one can be taken back', () => {
    const { c, file, read } = demo();
    const before = read();
    expect(keptPlans(c)).toEqual([]);
    rewritePlan(c, documentRevision(c, 'programme'), { ...before, budget: 30 });
    expect(keptPlans(c)).toEqual([1, 2]);
    expect(readCourseState(c).plans).toEqual([1, 2]);
    // What the viewer changed on the page since is kept as well, before the agent writes over it.
    writeFileSync(file, JSON.stringify({ ...read(), budget: 31 }));
    rewritePlan(c, documentRevision(c, 'programme'), { ...before, budget: 40 });
    expect(keptPlans(c)).toEqual([1, 2, 3, 4]);
    restoreKeptPlan(c, 1);
    expect(read()).toEqual(before);
    expect(keptPlans(c)).toEqual([1, 2, 3, 4, 5]);
    expect(() => restoreKeptPlan(c, 9)).toThrow('there is no version 9 of the plan');
});

test('a plan that is refused, for its version or its shape, leaves no version behind', () => {
    const { c, dir, read } = demo();
    const before = read();
    expect(() => rewritePlan(c, 'an-older-one', { ...before, budget: 30 })).toThrow(
        'programme.json was changed in the meantime',
    );
    expect(() => rewritePlan(c, documentRevision(c, 'programme'), { ...before, budget: -1 })).toThrow(
        /^programme\.json: budget: /,
    );
    expect(keptPlans(c)).toEqual([]);
    expect(readCourseState(c).plans).toEqual([]);
    // A kept plan that no longer holds is not taken back, and nothing is kept for the try.
    rewritePlan(c, documentRevision(c, 'programme'), { ...before, budget: 30 });
    writeFileSync(join(dir, 'versions/programme/1.json'), '{ "budget": 1 }');
    expect(() => restoreKeptPlan(c, 1)).toThrow(/^version 1 of the plan: modules: /);
    expect(keptPlans(c)).toEqual([1, 2]);
    expect(read().budget).toBe(30);
});

test('a plan that cannot be read is written over and not kept: there is nothing to go back to', () => {
    const { c, file, read } = demo();
    const before = read();
    writeFileSync(file, '{ "budget": ');
    rewritePlan(c, documentRevision(c, 'programme'), before);
    expect(keptPlans(c)).toEqual([1]);
    restoreKeptPlan(c, 1);
    expect(read()).toEqual(before);
});

test('the command the agent writes the plan with keeps its versions, and the page takes one back', async () => {
    const { c, env, dir, read } = demo();
    const before = read();
    const mine = join(dir, 'new.json');
    writeFileSync(mine, JSON.stringify({ ...before, budget: 30 }));
    const agent = await agentOf(env);
    const written = await agent('document', 'programme', mine, '--version', documentRevision(c, 'programme'));
    expect(written.status).toBe(0);
    expect(keptPlans(c)).toEqual([1, 2]);
    const { put } = await served({ bare: true }, env);
    expect((await put('POST', '/api/programme/restore', { version: 1 })).status).toBe(200);
    expect(read()).toEqual(before);
    expect((await put('POST', '/api/programme/restore', { version: 8 })).status).toBe(422);
});
