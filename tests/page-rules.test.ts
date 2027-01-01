// What the page decides by itself, held to plain values: no browser is needed for it.
import { expect, test } from 'vitest';
import type { CourseState, LessonState } from '../engine/shared/course/state.ts';
import { lessonToWatchFirst, minutesOf } from '../engine/web/data/lesson-rules.ts';
import { agreedPlan } from '../engine/web/plan/agreed-plan.ts';
import { firstSteps } from '../engine/web/start/first-steps.ts';

type Taught = Partial<LessonState> & { teaches?: string[]; needs?: string[] };

const lesson = (id: string, { teaches = [], needs = [], ...state }: Taught = {}): LessonState => ({
    id,
    title: id,
    module: 'orders',
    skipped: false,
    planned: { id, title: id, minutes: 5, teaches, needs },
    watch: 'ready',
    changed: [],
    versions: [1],
    silent: false,
    minutes: 5,
    ...state,
});
const courseOf = (state: Partial<CourseState>) =>
    ({ documents: {}, revisions: {}, making: {}, ...state }) as CourseState;

test('a course is as long as the lessons in it: a made one by its film, and none that was left out', () => {
    const lessons = [
        lesson('made', { minutes: 2.4 }),
        lesson('planned', { watch: 'nothing', minutes: 4 }),
        lesson('left out', { skipped: true }),
        lesson('of unknown length', { minutes: undefined }),
    ];
    expect(minutesOf(courseOf({ lessons }))).toBe(6);
});

test('the lesson to watch first is one that can be watched and teaches what the viewer has not learned yet', () => {
    const first = (...others: LessonState[]) => {
        const open = lesson('open', { needs: ['routes', 'carts'], teaches: ['orders'] });
        return lessonToWatchFirst(courseOf({ lessons: [open, ...others] }), open)?.id;
    };
    const routes = { teaches: ['routes'] };
    expect(first(lesson('other', { teaches: ['charging'] }))).toBeUndefined();
    expect(first(lesson('a', routes), lesson('b', routes))).toBe('a');
    expect(first(lesson('planned', { ...routes, watch: 'nothing' }), lesson('made', routes))).toBe('made');
    expect(first(lesson('left out', { ...routes, skipped: true }))).toBeUndefined();
    // Learned elsewhere, it need not be watched again; what is still missing is.
    const watched = lesson('watched', { ...routes, watched: '2026-01-01' });
    expect(first(watched, lesson('again', routes))).toBeUndefined();
    expect(first(watched, lesson('again', routes), lesson('carts', { teaches: ['carts'] }))).toBe('carts');
});

test('the plan is made once: when it is there, its step is done and starts nothing', () => {
    const read = { documents: { map: {} }, revisions: { profile: 'x' } } as unknown as Partial<CourseState>;
    const planStep = (state: Partial<CourseState>) => firstSteps(courseOf(state))[2];
    expect(planStep(read)).toMatchObject({ status: { mark: 'planned' }, startsWith: 'revise-programme' });
    const documents = { map: {}, programme: {} } as CourseState['documents'];
    expect(planStep({ ...read, documents })).toMatchObject({ status: { mark: 'done' }, startsWith: undefined });
});

test('a viewer has agreed to no plan when they see the first, or a new course under an old name', () => {
    expect(agreedPlan({ kept: undefined, newest: 3, canBeRead: true })).toBeUndefined();
    expect(agreedPlan({ kept: 2, newest: 3, canBeRead: true })).toBe(2);
    expect(agreedPlan({ kept: 3, newest: 1, canBeRead: true })).toBeUndefined();
    // Plans that cannot be read just now are not fewer plans.
    expect(agreedPlan({ kept: 3, newest: 1, canBeRead: false })).toBe(3);
});
