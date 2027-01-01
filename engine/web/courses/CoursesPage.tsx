import { useEffect, useState } from 'react';
import type { ListedCourse } from '../../shared/course/state.ts';
import { ConnectAgent } from '../agent/ConnectAgent.tsx';
import { Logo } from '../app/Logo.tsx';
import { ThemeChoice } from '../app/ThemeChoice.tsx';
import { useCourses } from '../data/courses.ts';
import { Hint } from '../ui/Hint.tsx';
import { Loading } from '../ui/Loading.tsx';
import { OutdatedNotice } from '../ui/OutdatedNotice.tsx';
import { CourseEntry } from './CourseEntry.tsx';

export function CoursesPage() {
    const { data: courses, isError, errorUpdateCount } = useCourses();
    if (courses) return <CourseList courses={courses} isOutdated={isError} />;
    if (errorUpdateCount > 0) return <Hint>The courses could not be read. The page tries again by itself.</Hint>;
    return <Loading>Reading the courses…</Loading>;
}

function CourseList({ courses, isOutdated }: { courses: ListedCourse[]; isOutdated: boolean }) {
    // Only what is there when the page opens takes the viewer into a course, and not what is left after one was deleted.
    const [onlyCourse] = useState(() => courseToEnter(courses));
    useEffect(() => {
        if (onlyCourse) enter(onlyCourse);
    }, [onlyCourse]);
    if (onlyCourse) return <Loading>Reading the courses…</Loading>;
    return (
        <div className="flex min-h-dvh flex-col gap-4 px-4 pt-3 pb-16 sm:px-6">
            <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <Logo />
                <div className="ml-auto">
                    <ThemeChoice />
                </div>
            </header>
            {isOutdated && <OutdatedNotice />}
            <main className="mx-auto flex w-full max-w-text flex-col gap-8 pt-6">
                <h1>{courses.length ? 'Your courses' : 'No course yet'}</h1>
                {courses.map((course) => (
                    <CourseEntry key={course.id} course={course} />
                ))}
                <section className="flex flex-col gap-3 border-t border-rule pt-6">
                    <h2>Learn {courses.length ? 'another' : 'a'} project</h2>
                    <Hint>Open your coding agent in the folder of that project and paste this line:</Hint>
                    <ConnectAgent />
                </section>
            </main>
        </div>
    );
}

/** The only course of an installation is opened without being chosen, unless the address asks for the list. */
function courseToEnter(courses: ListedCourse[]): string | undefined {
    const [course, ...others] = courses;
    const isListAskedFor = new URLSearchParams(location.search).has('all');
    return course?.state && others.length === 0 && !isListAskedFor ? course.id : undefined;
}

/** Its name goes into the address, so that the page stays on it when another course is added. */
function enter(course: string): void {
    const address = new URL(location.href);
    address.searchParams.set('course', course);
    location.replace(address);
}
