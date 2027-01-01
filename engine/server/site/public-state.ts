import type { PlannedLesson } from '../../shared/course/documents.ts';
import type { CourseState, LessonState } from '../../shared/course/state.ts';
import { selectPublicMap } from './public-map.ts';

/** Nothing of the one who had the course made. Every field is named: a new one stays private until it is put here. */
export function selectPublicState(state: CourseState): CourseState {
    const { course } = state.documents;
    const lessons = state.lessons.filter(isPublic).map(publicLesson);
    const { map, moduleMaps } = selectPublicMap(state);
    return {
        id: state.id,
        name: state.name,
        target: state.target,
        documents: {
            course: course && { name: course.name },
            map,
            programme: selectPublicPlan(
                state,
                lessons.map(({ id }) => id),
            ),
            profile: null,
            progress: null,
        },
        revisions: { course: '', profile: '', map: '', programme: '', progress: '' },
        making: {},
        moduleMaps,
        sizes: Object.fromEntries(
            Object.entries(state.sizes).filter(([id]) => map?.modules.some((module) => module.id === id)),
        ),
        lessons,
        agent: { is: 'away', waiting: 0 },
        queue: [],
        notes: [],
        plans: [],
        problems: [],
        troubles: [],
        update: false,
    };
}

const isPublic = ({ skipped, watch }: LessonState): boolean => !skipped && (watch === 'ready' || watch === 'changed');

const publicLesson = ({ id, title, module, planned, versions, made, minutes, silent }: LessonState): LessonState => ({
    id,
    title,
    module,
    skipped: false,
    planned: planned && publicPlannedLesson(planned),
    watch: 'ready',
    changed: [],
    // The films of the site are the newest ones.
    versions: versions.slice(-1),
    made,
    minutes,
    silent,
});

function selectPublicPlan({ documents: { programme: plan } }: CourseState, lessonIds: string[]) {
    if (!plan) return plan;
    const modules = plan.modules
        .map(({ id, title, about, depth, lessons }) => ({
            id,
            title,
            about,
            depth,
            lessons: lessons.filter((lesson) => lessonIds.includes(lesson.id)).map(publicPlannedLesson),
        }))
        .filter(({ lessons }) => lessons.length);
    return { budget: plan.budget, modules };
}

const publicPlannedLesson = ({ id, title, teaches, needs, minutes, outline }: PlannedLesson): PlannedLesson => ({
    id,
    title,
    teaches,
    needs,
    minutes,
    outline: outline && { points: outline.points, shows: [], scenes: [] },
});
