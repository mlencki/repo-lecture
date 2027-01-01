import { useRestoreLesson } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Button } from '../ui/Button.tsx';
import { Notice } from '../ui/Notice.tsx';

type Props = { lesson: string; version: number; newest: number; goTo(version: number): void };

export function NewerVersion({ lesson, version, newest, goTo }: Props) {
    const restore = useRestoreLesson();
    // Kept, a version becomes the newest one under a new number, and the viewer is on that one from then.
    const keepThisOne = () =>
        restore.mutate({ lesson, version }, { onSuccess: ({ version: restored }) => goTo(restored) });
    return (
        <Notice>
            <span role="status" className="flex-auto">
                A newer version of this lesson is ready.
            </span>
            <Button onClick={() => goTo(newest)}>Watch the newest</Button>
            <ActionButton action={restore} look="quiet" onPress={keepThisOne}>
                Keep this one
            </ActionButton>
        </Notice>
    );
}
