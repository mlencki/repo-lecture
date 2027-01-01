// One course. Its views are places in the address, and only the viewer goes from one to another: what the agent does
// changes what a view shows, never which one is open.

import { useQuery } from '@tanstack/react-query';
import { type RefObject, useEffect, useEffectEvent, useRef } from 'react';
import type { CourseState } from '../../shared/course/state.ts';
import { AgentQuestion } from '../agent/AgentQuestion.tsx';
import { CodeView } from '../code/CodeView.tsx';
import { courseQuery, useCourse } from '../data/course.ts';
import { useLiveUpdates } from '../data/live-updates.ts';
import { NotFound } from '../data/server.ts';
import { SITE } from '../data/site.ts';
import { ScenesView } from '../gallery/ScenesView.tsx';
import { LessonView } from '../lesson/LessonView.tsx';
import { NotesView } from '../notes/NotesView.tsx';
import { PlanView } from '../plan/PlanView.tsx';
import { ProfileView } from '../profile/ProfileView.tsx';
import { StartView } from '../start/StartView.tsx';
import { Button } from '../ui/Button.tsx';
import { Hint } from '../ui/Hint.tsx';
import { Loading } from '../ui/Loading.tsx';
import { OutdatedNotice } from '../ui/OutdatedNotice.tsx';
import { describeRefusal } from '../ui/status.ts';
import { CourseProblems } from './CourseProblems.tsx';
import { ErrorBoundary } from './ErrorBoundary.tsx';
import { Header } from './Header.tsx';
import { HOME } from './Logo.tsx';
import { entranceOf, type Place, placeIn, useHash } from './place.ts';

export function CoursePage() {
    useLiveUpdates();
    const { data: course, error } = useQuery(courseQuery);
    // A course that was deleted while its page was open is not shown on as if it were only out of reach.
    if (error && (!course || error instanceof NotFound))
        return (
            <Hint>
                The course could not be read: {describeRefusal(error)} {!SITE && <a href={HOME}>All courses</a>}
            </Hint>
        );
    return course ? <OpenCourse isOutdated={error !== null} /> : <ReadingCourse />;
}

const ReadingCourse = () => <Loading>Reading the course…</Loading>;

function OpenCourse({ isOutdated }: { isOutdated: boolean }) {
    const course = useCourse();
    const hash = useHash();
    const place = placeIn(hash);
    useEntrance(course, hash, place);
    useTitle(course, place);
    const main = useBeginning(hash);
    return (
        <div className="flex min-h-dvh flex-col gap-4 px-4 pt-3 pb-16 sm:px-6">
            <SkipLink to={main} />
            <Header place={place} />
            <main ref={main} tabIndex={-1} className="flex min-w-0 flex-col gap-4 *:w-full">
                {isOutdated && <OutdatedNotice />}
                <CourseProblems />
                <AgentQuestion />
                <ErrorBoundary place={hash}>{place ? <View place={place} /> : <ReadingCourse />}</ErrorBoundary>
            </main>
        </div>
    );
}

/** An address that names no place is made to name one, so that from then on only the viewer changes it. */
function useEntrance(course: CourseState, hash: string, place: Place | undefined): void {
    const enter = useEffectEvent(() => {
        if (!place) location.replace(`#${entranceOf(course)}`);
    });
    // biome-ignore lint/correctness/useExhaustiveDependencies: another address is what brings the viewer to an entrance
    useEffect(() => enter(), [hash]);
}

/** A view begins at its top, and for the keyboard at its heading: not where the link was that led there. */
function useBeginning(place: string): RefObject<HTMLElement | null> {
    const main = useRef<HTMLElement>(null);
    const shownPlace = useRef(place);
    useEffect(() => {
        const cameFrom = shownPlace.current;
        shownPlace.current = place;
        if (!cameFrom || cameFrom === place) return;
        scrollTo(0, 0);
        const heading = main.current?.querySelector('h1') ?? main.current;
        if (!heading) return;
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
    }, [place]);
    return main;
}

const SkipLink = ({ to }: { to: RefObject<HTMLElement | null> }) => (
    <div className="absolute top-3 left-4 z-2 not-focus-within:sr-only">
        <Button onClick={() => to.current?.focus()}>Go to the content</Button>
    </div>
);

const TITLES: Record<Exclude<Place['view'], 'lesson'>, string> = {
    start: 'Getting started',
    plan: 'The plan',
    notes: 'Notes',
    code: 'The code',
    profile: 'About you',
    scenes: 'Scenes',
};

function useTitle({ name, lessons }: CourseState, place: Place | undefined): void {
    const lesson = place?.view === 'lesson' && lessons.find(({ id }) => id === place.lesson)?.title;
    const view = place && place.view !== 'lesson' && TITLES[place.view];
    const title = [lesson || view, name].filter(Boolean).join(' · ');
    useEffect(() => {
        document.title = title;
    }, [title]);
}

function View({ place }: { place: Place }) {
    switch (place.view) {
        case 'start':
            return <StartView />;
        case 'lesson':
            return <LessonView id={place.lesson} from={place.from} />;
        case 'plan':
            return <PlanView />;
        case 'notes':
            return <NotesView />;
        case 'code':
            return <CodeView place={place.page} />;
        case 'profile':
            return <ProfileView />;
        case 'scenes':
            return <ScenesView />;
    }
}
