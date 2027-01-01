import type { DocumentOf } from '../../shared/course/documents.ts';
import type { LessonState } from '../../shared/course/state.ts';
import { canWatch } from '../data/lesson-rules.ts';

type Props = { plan?: DocumentOf<'programme'> | null; lessons: LessonState[] };

/** The course as one length of time: a lesson is as wide as its minutes, and is filled once it can be watched. */
export function LessonStrip({ plan, lessons }: Props) {
    const modules = plan?.modules.filter((module) => module.depth !== 'skip') ?? [];
    const canBeWatched = (id: string) => lessons.some((lesson) => lesson.id === id && canWatch(lesson));
    return (
        <div className="mt-1 flex gap-3" aria-hidden="true">
            {modules.map(({ id, title, lessons: planned }) => (
                <div
                    key={id}
                    className="min-w-0 basis-0"
                    style={{ flexGrow: planned.reduce((sum, lesson) => sum + lesson.minutes, 0) }}
                >
                    <div className="flex h-2 gap-1">
                        {planned.map((lesson) => (
                            <i
                                key={lesson.id}
                                className={`basis-0 rounded-sm ${canBeWatched(lesson.id) ? 'bg-accent' : 'bg-lit'}`}
                                style={{ flexGrow: lesson.minutes }}
                            />
                        ))}
                    </div>
                    <p className="mt-1 truncate text-xs text-ink-muted">{title}</p>
                </div>
            ))}
        </div>
    );
}
