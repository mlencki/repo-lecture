import { useState } from 'react';
import { useCourse } from '../data/course.ts';
import { useRestorePlan } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';

const NONE = 0;

export function EarlierPlans() {
    const earlier = useCourse().plans.slice(0, -1).reverse();
    const [chosen, setChosen] = useState(NONE);
    const restore = useRestorePlan();
    if (earlier.length === 0) return null;
    const goBack = () => restore.mutate(chosen, { onSuccess: () => setChosen(NONE) });
    return (
        <div className="flex flex-wrap items-center gap-3 text-ink-muted">
            <label className="flex flex-wrap items-center gap-3">
                Go back to an earlier plan
                <select value={chosen} onChange={(event) => setChosen(Number(event.target.value))}>
                    <option value={NONE}>Choose…</option>
                    {earlier.map((plan) => (
                        <option key={plan} value={plan}>
                            Plan {plan}
                        </option>
                    ))}
                </select>
            </label>
            {chosen !== NONE && (
                <ActionButton action={restore} onPress={goBack}>
                    Go back to plan {chosen}
                </ActionButton>
            )}
        </div>
    );
}
