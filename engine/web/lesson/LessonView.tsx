import type { LessonState } from '../../shared/course/state.ts';
import { useCourse } from '../data/course.ts';
import { usePlanFolded } from '../data/kept-in-browser.ts';
import { lessonToWatchFirst } from '../data/lesson-rules.ts';
import { CoursePlan } from '../plan/CoursePlan.tsx';
import { LessonActions } from '../plan/LessonActions.tsx';
import { Hint } from '../ui/Hint.tsx';
import { Status } from '../ui/Status.tsx';
import { lessonStatus } from '../ui/status.ts';
import { LessonHeading, PLAN_ID } from './LessonHeading.tsx';
import { Poster } from './Poster.tsx';
import { WatchLesson } from './WatchLesson.tsx';

/** `from` is the second to watch it from. */
export function LessonView({ id, from }: { id: string; from: number }) {
    const { lessons, documents } = useCourse();
    const lesson = lessons.find((each) => each.id === id);
    const isPlanFolded = usePlanFolded() && lesson !== undefined;
    const module = documents.programme?.modules.find((each) => each.id === lesson?.module)?.title;
    return (
        <div
            className={`d-grid grid-cols-[minmax(0,1fr)] items-start gap-8 ${isPlanFolded ? '' : 'lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]'}`}
        >
            <section className="flex min-w-0 flex-col gap-3 *:mx-auto *:w-theatre">
                {!lesson && (
                    <Hint role="alert">This lesson is no longer in the course. Choose another one from the plan.</Hint>
                )}
                {lesson && <WatchFirst lesson={lesson} />}
                {lesson?.watch === 'nothing' && <NotMade lesson={lesson} module={module} />}
                {lesson && lesson.watch !== 'nothing' && (
                    <WatchLesson key={id} lesson={lesson} module={module} from={from} />
                )}
            </section>
            <div id={PLAN_ID} className={isPlanFolded ? 'lg:hidden' : ''}>
                <CoursePlan openLesson={id} />
            </div>
        </div>
    );
}

function WatchFirst({ lesson }: { lesson: LessonState }) {
    const needed = lessonToWatchFirst(useCourse(), lesson);
    if (!needed) return null;
    return (
        <Hint>
            Watch first: <a href={`#${needed.id}`}>{needed.title}</a>, which explains what this lesson takes as known.
        </Hint>
    );
}

function NotMade({ lesson, module }: { lesson: LessonState; module?: string }) {
    return (
        <>
            <LessonHeading lesson={lesson} module={module} />
            <div className="d-grid aspect-16/9 overflow-clip rounded-lg border border-rule">
                <Poster lesson={lesson} module={module}>
                    <section className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3" aria-label="How far it is">
                        <span role="status">
                            <Status status={lessonStatus(lesson)} />
                        </span>
                        <LessonActions lesson={lesson} />
                    </section>
                </Poster>
            </div>
        </>
    );
}
