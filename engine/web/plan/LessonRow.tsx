import './lesson-row.css';
import type { LessonState } from '../../shared/course/state.ts';
import { canWatch } from '../data/lesson-rules.ts';
import { buttonClasses } from '../ui/Button.tsx';
import { SmallPrint, StatusMark } from '../ui/Status.tsx';
import { lessonStatus, type Mark } from '../ui/status.ts';
import { lengthInMinutes } from '../ui/times.ts';
import { LessonActions } from './LessonActions.tsx';

const TEXT_COLOURS: Partial<Record<Mark, string>> = { work: 'text-accent', ask: 'text-warm', fail: 'text-warm' };

export function LessonRow({ lesson, isOpen }: { lesson: LessonState; isOpen: boolean }) {
    const { mark, text, note } = lessonStatus(lesson);
    // Beside a lesson the mark says it to the eye, and the words are there for a screen reader alone.
    const isPlain = lesson.watch === 'ready' && mark === 'ready';
    return (
        <li
            className="lesson-row"
            data-lesson={lesson.id}
            data-making={lesson.work?.state === 'working' || undefined}
            aria-current={isOpen ? 'true' : undefined}
        >
            <StatusMark mark={lesson.watched && mark === 'ready' ? 'done' : mark} />
            <span className="wrap-anywhere [grid-area:title]">
                <a className="font-semibold text-inherit no-underline hover:underline" href={`#${lesson.id}`}>
                    {lesson.title}
                </a>
                {note && mark !== 'work' && <SmallPrint>{note}</SmallPrint>}
            </span>
            <span
                className={`text-sm [grid-area:status] ${TEXT_COLOURS[mark] ?? 'text-ink-muted'} ${isPlain ? 'group-data-beside/plan:sr-only' : ''}`}
            >
                {text}
            </span>
            <span className="text-right text-sm whitespace-nowrap text-ink-muted [grid-area:minutes]">
                {lesson.minutes !== undefined && lengthInMinutes(lesson.minutes)}
            </span>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-2 [grid-area:actions] @row:justify-end">
                <LessonActions lesson={lesson} />
                {canWatch(lesson) && !isOpen && (
                    <a
                        className={`${buttonClasses('main')} ${isPlain ? 'group-data-beside/plan:hidden' : ''}`}
                        href={`#${lesson.id}`}
                        aria-label={`Watch ${lesson.title}`}
                    >
                        Watch
                    </a>
                )}
            </span>
        </li>
    );
}
