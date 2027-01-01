import type { CourseState } from '../../shared/course/state.ts';
import { segmentIndexAt, stillTime } from '../../shared/lesson/film.ts';
import { useRemoveNote, useRequestWork } from '../data/course-actions.ts';
import { useFilm } from '../data/films.ts';
import { Still } from '../lesson/Still.tsx';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Status } from '../ui/Status.tsx';
import { type Status as StatusText, workStatus } from '../ui/status.ts';
import { clockTime } from '../ui/times.ts';

type Note = CourseState['notes'][number];

/** `version` is the newest of the lesson; none when it cannot be watched any more. */
export function NoteCard({ note, version }: { note: Note; version?: number }) {
    const remove = useRemoveNote();
    return (
        <article className="d-grid items-start gap-x-6 gap-y-3 border-t border-rule py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
            <Moment note={note} version={version} />
            <div className="flex min-w-0 flex-col items-start gap-2 wrap-anywhere">
                {note.said && <p className="text-sm text-ink-muted">“{note.said}”</p>}
                <p className="whitespace-pre-wrap">{note.text}</p>
                {note.kind === 'question' && <Answer note={note} />}
                <ActionButton
                    action={remove}
                    look="quiet"
                    label={`Remove: ${note.text}`}
                    onPress={() => remove.mutate(note.id)}
                >
                    Remove
                </ActionButton>
            </div>
        </article>
    );
}

function Moment({ note, version }: { note: Note; version?: number }) {
    const { data: film } = useFilm(note.lesson, version);
    // A film made again since then may be shorter: its last moment, then.
    const time = Math.min(note.time, film?.total ?? note.time);
    return (
        <a
            className="relative aspect-16/9 w-[13rem] rounded-lg bg-panel max-w-full text-ink no-underline hover:opacity-80"
            href={`#${note.lesson}@${Math.floor(time)}`}
        >
            {film && <Still film={film} time={stillTime(film.segments[segmentIndexAt(film, time)])} />}
            <span className="absolute right-1 bottom-1 rounded-sm bg-ground px-2 font-code text-xs">
                <span className="sr-only">Watch from </span>
                {clockTime(note.time)}
            </span>
        </a>
    );
}

function Answer({ note }: { note: Note }) {
    const request = useRequestWork();
    if (note.answer)
        return <p className="self-stretch rounded-md bg-panel px-4 py-3 whitespace-pre-wrap">{note.answer}</p>;
    const hasFailed = !note.work || note.work.state === 'failed';
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 self-stretch rounded-md border border-dashed border-rule px-4 py-3 text-sm text-ink-muted">
            <Status status={answerStatus(note)} />
            {hasFailed && (
                <ActionButton
                    action={request}
                    onPress={() => request.mutate({ kind: 'answer-note', note: note.id, lesson: note.lesson })}
                >
                    Ask again
                </ActionButton>
            )}
        </div>
    );
}

function answerStatus({ work }: Note): StatusText {
    if (!work) return { mark: 'planned', text: 'Not answered' };
    const status = workStatus(work);
    return work.state === 'failed' ? { ...status, text: 'Could not be answered' } : status;
}
