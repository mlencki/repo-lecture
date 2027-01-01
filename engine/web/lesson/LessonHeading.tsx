import type { ReactNode } from 'react';
import type { LessonState } from '../../shared/course/state.ts';
import { keepPlanFolded, usePlanFolded } from '../data/kept-in-browser.ts';
import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { lengthInMinutes } from '../ui/times.ts';

export const PLAN_ID = 'plan-beside';

type Props = {
    lesson: LessonState;
    /** The title of the module of the plan it is in. */
    module?: string;
    children?: ReactNode;
};

export const LessonHeading = ({ lesson, module, children }: Props) => (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="flex min-w-0 flex-[1_1_16rem] flex-wrap items-baseline gap-x-3">
            <h1 className="text-xl">{lesson.title}</h1>
            <p className="text-sm text-ink-muted">
                {[module, lesson.minutes && lengthInMinutes(lesson.minutes)].filter(Boolean).join(', ')}
            </p>
        </div>
        {children}
        <PlanToggle />
    </header>
);

/** In a narrow window the plan stands under the lesson and takes it no room. */
function PlanToggle() {
    const isFolded = usePlanFolded();
    const label = isFolded ? 'Show the plan' : 'Hide the plan';
    return (
        <span className="max-lg:hidden">
            <Button
                look="icon"
                aria-label={label}
                title={label}
                aria-expanded={!isFolded}
                aria-controls={PLAN_ID}
                onClick={() => keepPlanFolded(!isFolded)}
            >
                <Icon name="list" />
            </Button>
        </span>
    );
}
