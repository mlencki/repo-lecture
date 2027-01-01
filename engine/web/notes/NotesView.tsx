import { many } from '../../shared/format.ts';
import { useCourse } from '../data/course.ts';
import { NamedLink } from '../ui/NamedLink.tsx';
import { ViewHeader } from '../ui/ViewHeader.tsx';
import { NoteCard } from './NoteCard.tsx';

export function NotesView() {
    const { notes } = useCourse();
    const lessons = [...new Set(notes.map((note) => note.lesson))];
    const unanswered = notes.filter((note) => note.kind === 'question' && !note.answer).length;
    return (
        <div className="mx-auto flex max-w-text flex-col gap-8 pt-6">
            <ViewHeader
                title="Notes"
                lead={
                    notes.length === 0
                        ? 'Nothing is noted yet. While a lesson plays, the field under it takes a note or a question about that moment.'
                        : `${many(notes.length, 'note')}${unanswered ? `, ${unanswered} without an answer yet` : ''}.`
                }
            />
            {lessons.map((lesson) => (
                <NotesOfLesson key={lesson} id={lesson} />
            ))}
        </div>
    );
}

function NotesOfLesson({ id }: { id: string }) {
    const { lessons, notes } = useCourse();
    const lesson = lessons.find((each) => each.id === id);
    const written = notes.filter((note) => note.lesson === id).sort((one, other) => one.time - other.time);
    return (
        <section>
            <h2 className="mb-3">
                <NamedLink href={`#${id}`}>{lesson?.title ?? id}</NamedLink>
            </h2>
            {written.map((note) => (
                <NoteCard key={note.id} note={note} version={lesson?.versions.at(-1)} />
            ))}
        </section>
    );
}
