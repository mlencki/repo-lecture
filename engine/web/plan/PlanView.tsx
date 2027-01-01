import { useCourse } from '../data/course.ts';
import { CoursePlan } from './CoursePlan.tsx';

export function PlanView() {
    if (useCourse().documents.programme) return <CoursePlan />;
    return (
        <section className="mx-auto max-w-rows pt-6">
            <h1>No plan yet</h1>
            <p className="mt-3 text-lg text-ink-muted">
                It comes once your project was read: <a href="#start">see how far that is</a>.
            </p>
        </section>
    );
}
