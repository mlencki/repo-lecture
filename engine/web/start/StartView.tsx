// The first minutes of a course: the agent reads the project while the viewer says who the course is for, and the plan
// comes of both.
import { useCourse } from '../data/course.ts';
import { useRequestWork } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { StatusMark } from '../ui/Status.tsx';
import { AboutYou } from './AboutYou.tsx';
import { type FirstStep, firstSteps } from './first-steps.ts';

export function StartView() {
    const course = useCourse();
    return (
        <div className="mx-auto d-grid max-w-rows gap-x-16 gap-y-12 pt-8 lg:grid-cols-2">
            <div>
                <h1>Getting to know {course.name}</h1>
                <p className="mt-4 text-lg text-ink-muted">
                    From here on, everything happens on this page. Just leave the window of your agent open.
                </p>
                <ol className="mt-8">
                    {firstSteps(course).map((step) => (
                        <Step key={step.name} step={step} />
                    ))}
                </ol>
            </div>
            <AboutYou />
        </div>
    );
}

function Step({ step: { name, about, status, startsWith } }: { step: FirstStep }) {
    const request = useRequestWork();
    return (
        <li className="group/step flex gap-4">
            <div className="flex flex-col items-center gap-1 pt-1">
                <StatusMark mark={status.mark} size={24} />
                <span className="w-[2px] flex-1 bg-rule group-last/step:hidden" />
            </div>
            <div className="flex flex-col items-start gap-1 pb-8 text-ink-muted">
                <h2 className={status.mark === 'planned' ? '' : 'text-ink'}>{name}</h2>
                <p>{about}</p>
                {status.text && status.mark !== 'done' && (
                    <p className="text-ink">
                        {status.text}
                        {status.note && `. ${status.note}`}
                    </p>
                )}
                {startsWith && (
                    <ActionButton action={request} onPress={() => request.mutate({ kind: startsWith })}>
                        {status.mark === 'fail' ? 'Try again' : 'Start'}
                    </ActionButton>
                )}
            </div>
        </li>
    );
}
