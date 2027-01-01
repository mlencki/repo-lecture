import type { ReactNode } from 'react';
import type { CourseState, LessonState, ListedCourse } from '../../shared/course/state.ts';
import { many } from '../../shared/format.ts';
import { canWatch, includedLessons, minutesOf, nextLesson } from '../data/lesson-rules.ts';
import { Poster } from '../lesson/Poster.tsx';
import { CourseTroubles } from '../ui/CourseTroubles.tsx';
import { Hint } from '../ui/Hint.tsx';
import { NamedLink } from '../ui/NamedLink.tsx';
import { Status } from '../ui/Status.tsx';
import { agentStatus, describeTrouble } from '../ui/status.ts';
import { DeleteCourse } from './DeleteCourse.tsx';
import { LessonStrip } from './LessonStrip.tsx';

const ENTRY = 'flex flex-col gap-3 border-t border-rule pt-6';

export function CourseEntry({ course }: { course: ListedCourse }) {
    if (course.state) return <ReadableCourse course={course} state={course.state} />;
    return (
        <article className={ENTRY}>
            <h2>{course.name}</h2>
            <Hint>{course.trouble ? describeTrouble(course.trouble, { hasLessons: false }) : course.error}</Hint>
            <Footer course={course} />
        </article>
    );
}

function ReadableCourse({ course, state }: { course: ListedCourse; state: CourseState }) {
    const address = `?course=${encodeURIComponent(course.id)}`;
    const next = nextLesson(state);
    const module = state.documents.programme?.modules.find(({ id }) => id === next?.module)?.title;
    return (
        <article className="d-grid items-start gap-3 border-t border-rule pt-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] sm:gap-6">
            {/* In a narrow window the picture stands between the name and the rest. */}
            <div className="flex min-w-0 flex-col gap-3 max-sm:contents">
                <h2 className="max-sm:-order-2">
                    <NamedLink href={address}>{course.name}</NamedLink>
                </h2>
                {state.documents.map?.summary && <p>{state.documents.map.summary}</p>}
                <CourseTroubles course={state} />
                <Extent state={state} />
                <WayIn address={address} state={state} next={next} />
                <Footer course={course}>
                    {isAgentBusy(state) && <Status status={{ ...agentStatus(state), note: undefined }} />}
                </Footer>
            </div>
            {next && (
                <a
                    className="flex aspect-16/9 max-sm:-order-1 overflow-hidden rounded-lg border border-rule text-ink no-underline hover:border-accent"
                    href={`${address}#${next.id}`}
                >
                    <Poster lesson={next} module={module} />
                </a>
            )}
        </article>
    );
}

const isAgentBusy = ({ agent }: CourseState) => agent.is !== 'ready' && agent.is !== 'away';

function Extent({ state }: { state: CourseState }) {
    const lessons = includedLessons(state);
    if (lessons.length === 0) return null;
    const ready = lessons.filter(canWatch);
    const watched = ready.filter((lesson) => lesson.watched).length;
    return (
        <>
            <LessonStrip plan={state.documents.programme} lessons={lessons} />
            <Hint>
                {many(lessons.length, 'lesson')}, {many(minutesOf(state), 'minute')}. {ready.length} ready to watch
                {watched > 0 && `, ${watched} watched`}.
            </Hint>
        </>
    );
}

function WayIn({ address, state, next }: { address: string; state: CourseState; next?: LessonState }) {
    if (!next)
        return (
            <p>
                <a href={address}>{state.step === 'plan' ? 'Choose the first lesson' : 'See how far it is'}</a>
            </p>
        );
    const hasBegun = includedLessons(state).some((lesson) => canWatch(lesson) && lesson.watched);
    const lead = hasBegun ? 'Go on with' : 'Start with';
    return (
        <p>
            {next.watched ? 'Watch again' : lead} <a href={`${address}#${next.id}`}>{next.title}</a>
        </p>
    );
}

const Footer = ({ course, children }: { course: ListedCourse; children?: ReactNode }) => (
    <footer className="flex items-center justify-between gap-4 text-sm">
        {children || <span />}
        <DeleteCourse course={course} />
    </footer>
);
