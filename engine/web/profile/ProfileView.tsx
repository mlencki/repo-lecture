import { LONGEST_PROFILE } from '../../shared/course/words.ts';
import { useHoldReload } from '../data/reload.ts';
import { ActionError } from '../ui/ActionError.tsx';
import { Button } from '../ui/Button.tsx';
import { ChangedElsewhere } from './ChangedElsewhere.tsx';
import { useProfileText } from './use-profile-text.ts';

export function ProfileView() {
    const { text, setText, typed, saved, saving, isUnsaved, isChangedElsewhere, save, takeSaved } = useProfileText();
    useHoldReload(isUnsaved);
    return (
        <form
            className="mx-auto flex max-w-text flex-col gap-4 pt-6"
            onSubmit={(event) => {
                event.preventDefault();
                save(typed);
            }}
        >
            <h1>About you</h1>
            <label className="flex">
                <span className="sr-only">About you and this course</span>
                <textarea
                    rows={12}
                    value={text}
                    maxLength={LONGEST_PROFILE}
                    placeholder="What you know well and need no explanation of. What you are learning now. Why you want to learn this code. Anything lessons must never show. How you like to be spoken to."
                    onChange={(event) => setText(event.target.value)}
                />
            </label>
            {isChangedElsewhere && <ChangedElsewhere saved={saved} onTake={takeSaved} />}
            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" look="main" disabled={saving.isPending || typed === saved}>
                    Save
                </Button>
                <span className="text-ink-muted" role="status">
                    {saving.isSuccess && !isUnsaved && 'Saved. Your agent looks at the course again.'}
                </span>
                <ActionError error={saving.error} />
            </div>
        </form>
    );
}
