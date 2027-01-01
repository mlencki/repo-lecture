import type { DocumentOf } from '../../shared/course/documents.ts';
import { useCourse } from '../data/course.ts';
import { useSkipModule } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { LessonRow } from './LessonRow.tsx';

type Module = NonNullable<DocumentOf<'programme'>>['modules'][number];

export function PlanModule({ module, openLesson }: { module: Module; openLesson?: string }) {
    const isSkipped = module.depth === 'skip';
    const word = isSkipped ? 'Include' : 'Skip';
    const skip = useSkipModule();
    const lessons = useCourse().lessons.filter((lesson) => lesson.module === module.id);
    return (
        <article>
            <header className="flex items-baseline justify-between gap-4 px-3 @row:px-4">
                <h2 className={`group-data-beside/plan:text-lg ${isSkipped ? 'text-ink-muted' : ''}`}>
                    {module.title}
                </h2>
                <ActionButton
                    action={skip}
                    look="quiet"
                    label={`${word} ${module.title}`}
                    onPress={() => skip.mutate({ module: module.id, skipped: !isSkipped })}
                >
                    {word}
                </ActionButton>
            </header>
            <p className="mt-1 px-3 text-ink-muted group-data-beside/plan:hidden @row:px-4">{module.about}</p>
            {!isSkipped && (
                <ul className="mt-2">
                    {lessons.map((lesson) => (
                        <LessonRow key={lesson.id} lesson={lesson} isOpen={lesson.id === openLesson} />
                    ))}
                </ul>
            )}
        </article>
    );
}
