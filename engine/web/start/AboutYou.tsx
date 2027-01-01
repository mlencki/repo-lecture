import { LONGEST_PROFILE } from '../../shared/course/words.ts';
import { useCourse } from '../data/course.ts';
import { useHoldReload } from '../data/reload.ts';
import { ChangedElsewhere } from '../profile/ChangedElsewhere.tsx';
import { useProfileText } from '../profile/use-profile-text.ts';
import { ActionError } from '../ui/ActionError.tsx';
import { Button } from '../ui/Button.tsx';
import { Hint } from '../ui/Hint.tsx';

const CARD = 'flex flex-col gap-4 self-start rounded-lg bg-panel p-4 sm:p-8';

export function AboutYou() {
    const { revisions } = useCourse();
    const { text, setText, typed, saved, saving, isUnsaved, isChangedElsewhere, save, takeSaved } = useProfileText();
    // Nothing said is an answer too.
    const isAnswered = revisions.profile !== '' && (saving.isSuccess || !isUnsaved);
    useHoldReload(isUnsaved && !isAnswered);
    if (isAnswered) return <Thanks />;
    return (
        <form
            className={CARD}
            onSubmit={(event) => {
                event.preventDefault();
                save(typed);
            }}
        >
            <h2>A few words about you</h2>
            <div className="text-ink-muted" id="about-you-asks">
                <p>Tell your agent, in your own words:</p>
                <ul className="mt-2 list-disc pl-4 text-ink marker:text-accent">
                    <li>what you do, and what you already know well</li>
                    <li>what you would like to understand</li>
                    <li>how much time you have</li>
                    <li>anything the lessons must never show</li>
                </ul>
            </div>
            <textarea
                aria-label="About you and this course"
                aria-describedby="about-you-asks"
                className="bg-ground"
                rows={9}
                value={text}
                maxLength={LONGEST_PROFILE}
                onChange={(event) => setText(event.target.value)}
            />
            {isChangedElsewhere && <ChangedElsewhere saved={saved} onTake={takeSaved} />}
            <div className="flex flex-wrap items-center gap-4">
                <Button type="submit" look="main" disabled={saving.isPending || !typed}>
                    Save
                </Button>
                {!isChangedElsewhere && (
                    <Button look="quiet" disabled={saving.isPending} onClick={() => save('')}>
                        Skip
                    </Button>
                )}
                <ActionError error={saving.error} />
            </div>
        </form>
    );
}

function Thanks() {
    const { documents } = useCourse();
    return (
        <section className={CARD}>
            <h2>Thank you</h2>
            <p>There is nothing for you to do now. The plan comes up on this page when it is ready.</p>
            <Hint>
                You can change what you said under <a href="#profile">About you</a>
                {documents.map && (
                    <>
                        , or look at <a href="#code">what was found in the code</a>
                    </>
                )}
                .
            </Hint>
        </section>
    );
}
