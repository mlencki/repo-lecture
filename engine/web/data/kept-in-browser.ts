// What the browser of the viewer remembers: where they were in a course, the plan they last agreed to, and whether the
// plan beside a lesson is folded.
import { useSyncExternalStore } from 'react';
import { readStored, removeStored, store } from './browser-storage.ts';

const placeKey = (course: string) => `place ${location.pathname} ${course}`;
const planKey = (course: string) => `plan ${course}`;

/** A lesson and the second it was left at, in the form of the address: 01-01-an-order@15. */
export const placeLeft = (course: string): string => readStored(placeKey(course)) ?? '';

export const keepPlace = (course: string, lesson: string, second: number): void =>
    store(placeKey(course), `${lesson}@${Math.floor(second)}`);

export const useKeptAgreedPlan = (course: string): number | undefined => Number(useKept(planKey(course))) || undefined;

export const keepAgreedPlan = (course: string, plan: number): void => keep(planKey(course), String(plan));

const FOLDED_KEY = 'plan folded';

export const usePlanFolded = (): boolean => useKept(FOLDED_KEY) === 'yes';

export const keepPlanFolded = (isFolded: boolean): void => keep(FOLDED_KEY, isFolded ? 'yes' : 'no');

/** One made later under the name of a deleted course is another course. */
export function forgetCourse(course: string): void {
    removeStored(placeKey(course));
    removeStored(planKey(course));
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    // Told only of what another window keeps.
    addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        removeEventListener('storage', listener);
    };
}

const useKept = (key: string): string | null => useSyncExternalStore(subscribe, () => readStored(key));

function keep(key: string, value: string): void {
    store(key, value);
    for (const listener of listeners) listener();
}
