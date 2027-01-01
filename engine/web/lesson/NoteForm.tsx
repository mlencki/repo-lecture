import { useState } from 'react';
import { useAddNote } from '../data/course-actions.ts';
import { useHoldReload } from '../data/reload.ts';
import { ActionError } from '../ui/ActionError.tsx';
import { Button } from '../ui/Button.tsx';
import { clearIfStill } from '../ui/clear-if-still.ts';
import { clockTime } from '../ui/times.ts';
import { getTime } from './stage-time.ts';

/** A note belongs to the moment it was begun at, in the version it was begun in: the lesson may play on while it is written. */
export function NoteForm({ lesson, version }: { lesson: string; version: number }) {
    const [text, setText] = useState('');
    const [begun, setBegun] = useState({ time: 0, version });
    const [confirmation, setConfirmation] = useState('');
    const add = useAddNote();
    useHoldReload(text !== '');

    const write = (next: string) => {
        if (!text) setBegun({ time: getTime(), version });
        setConfirmation('');
        setText(next);
    };
    const save = (kind: 'note' | 'question') => {
        const confirm = () => {
            setConfirmation(
                kind === 'question'
                    ? `Asked at ${clockTime(begun.time)}. The answer comes to Notes.`
                    : `Noted at ${clockTime(begun.time)}.`,
            );
            setText(clearIfStill(text));
        };
        add.mutate({ lesson, ...begun, text, kind }, { onSuccess: confirm });
    };
    const hint = text
        ? `About ${clockTime(begun.time)}.`
        : 'A note is kept for you. The answer to a question comes to Notes.';
    const cannotSave = add.isPending || !text.trim();
    return (
        <form
            className="d-grid grid-cols-2 items-start gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
            onSubmit={(event) => event.preventDefault()}
        >
            <textarea
                className="max-sm:col-span-full"
                aria-label="A note about this moment"
                placeholder="Something to remember about this moment, or something you want explained"
                rows={2}
                value={text}
                onChange={(event) => write(event.target.value)}
            />
            <Button disabled={cannotSave} onClick={() => save('note')}>
                Save a note
            </Button>
            <Button disabled={cannotSave} onClick={() => save('question')}>
                Ask your agent
            </Button>
            <span className="col-span-full text-sm text-ink-muted" role="status">
                {confirmation || hint}
            </span>
            <ActionError error={add.error} />
        </form>
    );
}
