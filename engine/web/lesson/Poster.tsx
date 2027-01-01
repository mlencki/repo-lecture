// The title screen of a lesson: what stands where the picture will be while it is not playing yet, or is not made yet.
// The lines of the logo at its right make a play button: lit when the lesson can be watched, drawn line by line while
// the agent makes it.
import type { ReactNode } from 'react';
import type { LessonState } from '../../shared/course/state.ts';
import { LogoLines } from '../ui/LogoLines.tsx';

const MOST_POINTS = 4;
// A small one, as in the list of courses, is its title and the logo.
const COVERAGE = 'mt-[1.4em] d-grid gap-[0.35em] text-[max(0.875rem,1.7cqw)] text-ink-muted @max-[28rem]:hidden';

type Props = { lesson: LessonState; module?: string; children?: ReactNode };

export const Poster = ({ lesson, module, children }: Props) => (
    <div className="@container d-grid size-full bg-panel">
        <div className="d-grid grid-cols-[minmax(0,1fr)_27%] items-center gap-[8%] px-[6%] py-6">
            <div className="wrap-anywhere">
                {module && <p className="text-[max(0.75rem,1.7cqw)] text-accent">{module}</p>}
                <p className="mt-[0.3em] text-[max(1.0625rem,4.4cqw)]/[1.12] font-bold tracking-tight text-balance">
                    {lesson.title}
                </p>
                <Coverage planned={lesson.planned} />
                {children}
            </div>
            <LogoLines state={progressOf(lesson)} />
        </div>
    </div>
);

function progressOf({ watch, work }: LessonState): 'ready' | 'making' | 'planned' {
    if (watch !== 'nothing') return 'ready';
    return work?.state === 'working' ? 'making' : 'planned';
}

function Coverage({ planned }: { planned: LessonState['planned'] }) {
    const points = planned?.outline?.points;
    if (points)
        return (
            <ul className={COVERAGE}>
                {points.slice(0, MOST_POINTS).map((point) => (
                    <li key={point}>{point}</li>
                ))}
            </ul>
        );
    if (!planned?.teaches.length) return null;
    return <p className={COVERAGE}>Explains {planned.teaches.join(', ')}.</p>;
}
