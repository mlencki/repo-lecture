import { useRef } from 'react';
import type { ListedCourse } from '../../shared/course/state.ts';
import { many } from '../../shared/format.ts';
import { useDeleteCourse } from '../data/courses.ts';
import { canWatch } from '../data/lesson-rules.ts';
import { ActionError } from '../ui/ActionError.tsx';
import { Button } from '../ui/Button.tsx';
import { Hint } from '../ui/Hint.tsx';

export function DeleteCourse({ course: { id, name, state } }: { course: ListedCourse }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const deletion = useDeleteCourse();
    const lessons = state?.lessons.filter(canWatch).length ?? 0;
    return (
        <>
            <Button look="quiet" aria-label={`Delete ${name}`} onClick={() => dialog.current?.showModal()}>
                Delete
            </Button>
            <dialog
                ref={dialog}
                className="w-panel max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-lg border border-rule bg-panel p-6 text-ink backdrop:bg-[rgb(0_0_0/0.55)] open:flex"
                aria-label={`Delete ${name}?`}
            >
                <h2>Delete {name}?</h2>
                <p>
                    The whole course goes: {lessons > 0 && `${many(lessons, 'lesson')} with the voice, `}the plan, your
                    notes and what you watched. It cannot be brought back.
                </p>
                <Hint>The project it is about is not touched.</Hint>
                {state?.queue.some((request) => request.state === 'working') && (
                    <p>Your agent is working on this course now.</p>
                )}
                <ActionError error={deletion.error} />
                <form method="dialog" className="mt-2 flex flex-wrap justify-end gap-3">
                    {/* The first button has the focus when the dialog opens: Enter keeps the course. */}
                    <Button type="submit">Keep it</Button>
                    <Button look="main" disabled={deletion.isPending} onClick={() => deletion.mutate(id)}>
                        Delete the course
                    </Button>
                </form>
            </dialog>
        </>
    );
}
