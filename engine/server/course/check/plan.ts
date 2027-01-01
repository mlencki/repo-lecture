import type { Plan, PlannedLesson } from '../../../shared/course/documents.ts';
import type { CheckResult } from '../../check-result.ts';
import { findSourceProblems } from './sources.ts';

export function checkPlan(target: string, plan: Plan): CheckResult {
    const lessons = plan.modules.flatMap((module) => module.lessons);
    return {
        errors: [
            ...lessons.flatMap((lesson, index) => [
                ...(isRepeated(lessons, index) ? [`the lesson ${lesson.id} is planned twice`] : []),
                ...findOutlineProblems(target, lesson),
            ]),
            ...plan.modules
                .filter((_, index) => isRepeated(plan.modules, index))
                .map(({ id }) => `the module ${id} is there twice`),
        ],
        warnings: findConceptsTaughtTooLate(plan),
    };
}

export function findBudgetProblems({ budget, modules }: Plan): string[] {
    const minutes = modules
        .filter(({ depth }) => depth !== 'skip')
        .flatMap(({ lessons }) => lessons)
        .reduce((sum, lesson) => sum + lesson.minutes, 0);
    return budget > 0 && minutes > budget ? [`the lessons take ${minutes} minutes and the budget is ${budget}`] : [];
}

const isRepeated = (items: { id: string }[], index: number): boolean =>
    items.findIndex(({ id }) => id === items[index].id) !== index;

const findOutlineProblems = (target: string, { id, outline }: PlannedLesson): string[] =>
    (outline?.shows ?? []).flatMap((source, index) =>
        findSourceProblems(target, `${id}: outline.shows.${index}`, source),
    );

/** A concept that no lesson teaches counts as known to the viewer, and so does one of a module they skip. */
function findConceptsTaughtTooLate({ modules }: Plan): string[] {
    const lessonsOf = (each: Plan['modules']) => each.flatMap((module) => module.lessons);
    const known = lessonsOf(modules.filter(({ depth }) => depth === 'skip')).flatMap(({ teaches }) => teaches);
    const lessons = lessonsOf(modules.filter(({ depth }) => depth !== 'skip'));
    return lessons.flatMap(({ id, needs }, index) =>
        needs.flatMap((concept) => {
            if (known.includes(concept)) return [];
            const isTaughtBy = ({ teaches }: PlannedLesson) => teaches.includes(concept);
            if (lessons.slice(0, index).some(isTaughtBy)) return [];
            const later = lessons.slice(index + 1).find(isTaughtBy);
            return later ? [`${id} needs "${concept}", which only ${later.id} teaches, after it`] : [];
        }),
    );
}
