import { useState } from 'react';
import { useCourse } from '../data/course.ts';
import { useSaveProfile } from '../data/course-actions.ts';

/**
 * What the viewer writes about themselves. The agent or another window may write it meanwhile: then both texts are
 * shown, and the viewer decides.
 */
export function useProfileText() {
    const { documents, revisions } = useCourse();
    const saved = documents.profile?.about ?? '';
    const revision = revisions.profile;
    // What the field was filled from, or saved as last.
    const [base, setBase] = useState({ about: saved, revision });
    const [text, setText] = useState(saved);
    const saving = useSaveProfile();
    const typed = text.trim();
    const isChangedElsewhere = revision !== base.revision && typed !== saved;
    return {
        text,
        setText,
        typed,
        saved,
        saving,
        isUnsaved: typed !== base.about,
        isChangedElsewhere,
        save: (about: string) =>
            saving.mutate(
                { about, revision: isChangedElsewhere ? revision : base.revision },
                { onSuccess: ({ version }) => setBase({ about, revision: version }) },
            ),
        takeSaved() {
            setText(saved);
            setBase({ about: saved, revision });
        },
    };
}
