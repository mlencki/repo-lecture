import { useEffect } from 'react';
import { useCourse } from '../data/course.ts';
import { useRestorePlan } from '../data/course-actions.ts';
import { keepAgreedPlan, useKeptAgreedPlan } from '../data/kept-in-browser.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Button } from '../ui/Button.tsx';
import { Notice } from '../ui/Notice.tsx';
import { agreedPlan } from './agreed-plan.ts';

export function PlanChanged() {
    const { id } = useCourse();
    const { newest, agreed } = useAgreedPlan();
    const restore = useRestorePlan();
    if (newest <= agreed) return null;
    return (
        <Notice>
            <span role="status" className="flex-auto">
                Your agent changed the plan.
            </span>
            <Button onClick={() => keepAgreedPlan(id, newest)}>Fine</Button>
            <ActionButton action={restore} look="quiet" onPress={() => restore.mutate(agreed)}>
                Go back to how it was
            </ActionButton>
        </Notice>
    );
}

function useAgreedPlan() {
    const { id, plans, problems } = useCourse();
    // A plan is kept once another is written over it: until then the one there is will be the first.
    const newest = plans.at(-1) ?? 1;
    const agreed = agreedPlan({ kept: useKeptAgreedPlan(id), newest, canBeRead: problems.length === 0 });
    const isFirstLook = agreed === undefined;
    useEffect(() => {
        if (isFirstLook) keepAgreedPlan(id, newest);
    }, [id, newest, isFirstLook]);
    return { newest, agreed: agreed ?? newest };
}
