// The course lesson by lesson. On its own it is the view of the plan; beside a lesson that is watched it is also the way
// from one lesson to another.

import { isOpen } from '../../shared/course/requests.ts';
import { many } from '../../shared/format.ts';
import { useCourse } from '../data/course.ts';
import { useCancelMissingLessons, useRequestMissingLessons } from '../data/course-actions.ts';
import { canWatch, includedLessons, minutesOf } from '../data/lesson-rules.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Hint } from '../ui/Hint.tsx';
import { inSentence, workStatus } from '../ui/status.ts';
import { TellAgent } from '../ui/TellAgent.tsx';
import { EarlierPlans } from './EarlierPlans.tsx';
import { LessonRow } from './LessonRow.tsx';
import { PlanChanged } from './PlanChanged.tsx';
import { PlanModule } from './PlanModule.tsx';

export function CoursePlan({ openLesson }: { openLesson?: string }) {
    const { documents, lessons } = useCourse();
    const isOwnView = openLesson === undefined;
    const unplanned = lessons.filter((lesson) => !lesson.module);
    return (
        <section
            className="group/plan @container mx-auto flex w-full max-w-rows flex-col gap-6 not-data-beside:pt-6"
            data-beside={isOwnView ? undefined : true}
        >
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-3 @row:px-4">
                <div className="min-w-0 flex-[1_1_14rem]">
                    {isOwnView && <h1>Your course</h1>}
                    <Progress isOwnView={isOwnView} />
                </div>
                <MissingLessons />
            </header>
            <PlanChanged />
            {documents.programme?.modules.map((module) => (
                <PlanModule key={module.id} module={module} openLesson={openLesson} />
            ))}
            {unplanned.length > 0 && (
                <article>
                    <h2 className="px-3 group-data-beside/plan:text-lg @row:px-4">Not in the plan</h2>
                    <ul className="mt-2">
                        {unplanned.map((lesson) => (
                            <LessonRow key={lesson.id} lesson={lesson} isOpen={lesson.id === openLesson} />
                        ))}
                    </ul>
                </article>
            )}
            {isOwnView && <EarlierPlans />}
            <TellAgent
                kind="revise-programme"
                label="Want it different?"
                hint="Tell your agent what to change"
                placeholder="More about payments, drop the last lesson…"
            />
            <RevisionUnderWay />
        </section>
    );
}

function Progress({ isOwnView }: { isOwnView: boolean }) {
    const course = useCourse();
    const lessons = includedLessons(course);
    const ready = lessons.filter(canWatch).length;
    return (
        <p className="text-ink-muted group-not-data-beside/plan:mt-3 group-not-data-beside/plan:text-lg" role="status">
            {ready} of {many(lessons.length, 'lesson')} ready, about {many(minutesOf(course), 'minute')} in all.
            {isOwnView && ready > 0 && ready < lessons.length && ' You can start watching now.'}
        </p>
    );
}

function MissingLessons() {
    const lessons = includedLessons(useCourse());
    const request = useRequestMissingLessons();
    const cancel = useCancelMissingLessons();
    const missing = lessons.filter((lesson) => lesson.watch === 'nothing');
    if (missing.some(({ work }) => !work || work.state === 'failed'))
        return (
            <ActionButton action={request} look="main" onPress={() => request.mutate()}>
                {missing.length === lessons.length ? 'Make the whole course' : 'Make the rest'}
            </ActionButton>
        );
    if (!missing.some(({ work }) => work?.rest && work.state === 'waiting')) return null;
    return (
        <ActionButton action={cancel} look="quiet" onPress={() => cancel.mutate()}>
            Cancel all waiting
        </ActionButton>
    );
}

function RevisionUnderWay() {
    const { plan } = useCourse().making;
    if (!plan || !isOpen(plan)) return null;
    return <Hint role="status">Your change of the plan: {inSentence(workStatus(plan).text)}.</Hint>;
}
