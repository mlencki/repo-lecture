import { useCourse } from '../data/course.ts';
import { CourseTroubles } from '../ui/CourseTroubles.tsx';

export function CourseProblems() {
    const course = useCourse();
    const { problems } = course;
    return (
        <>
            <CourseTroubles course={course} />
            {problems.length > 0 && (
                <details className="rounded-lg bg-panel px-4 py-3">
                    <summary>A part of this course cannot be read. Your agent can repair it.</summary>
                    <ul>
                        {problems.map((problem) => (
                            <li key={problem}>{problem}</li>
                        ))}
                    </ul>
                </details>
            )}
        </>
    );
}
