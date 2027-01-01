import type { ReactNode } from 'react';
import { SITE } from '../data/site.ts';
import { ActionError } from './ActionError.tsx';
import { Button, type Look } from './Button.tsx';

type Props = {
    action: { isPending: boolean; error: Error | null };
    onPress(): void;
    /** What a screen reader says, where the words on the button do not name what it is about. */
    label?: string;
    look?: Look;
    children: ReactNode;
};

/** A button that sends something to the server, and says what went wrong. On a site nobody is there to be asked. */
export function ActionButton({ action, onPress, label, look, children }: Props) {
    if (SITE) return null;
    return (
        <>
            <Button look={look} aria-label={label} disabled={action.isPending} onClick={onPress}>
                {children}
            </Button>
            <ActionError error={action.error} />
        </>
    );
}
