import { useState } from 'react';
import { useRequestWork } from '../data/course-actions.ts';
import { useHoldReload } from '../data/reload.ts';
import { SITE } from '../data/site.ts';
import { ActionError } from './ActionError.tsx';
import { Button } from './Button.tsx';
import { clearIfStill } from './clear-if-still.ts';

type Props = {
    kind: 'refresh-map' | 'revise-programme';
    label: string;
    hint: string;
    placeholder: string;
};

export function TellAgent({ kind, label, hint, placeholder }: Props) {
    const [text, setText] = useState('');
    const request = useRequestWork();
    useHoldReload(text !== '');
    if (SITE) return null;
    return (
        <form
            className="mt-4 flex flex-wrap gap-2 border-t border-rule pt-6"
            onSubmit={(event) => {
                event.preventDefault();
                request.mutate({ kind, comment: text }, { onSuccess: () => setText(clearIfStill(text)) });
            }}
        >
            <label htmlFor={`tell-${kind}`} className="basis-full font-bold">
                {label}
            </label>
            <input
                id={`tell-${kind}`}
                className="min-w-0 flex-[1_1_16rem]"
                aria-description={hint}
                placeholder={placeholder}
                value={text}
                onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" disabled={request.isPending || !text.trim()}>
                Send
            </Button>
            <ActionError error={request.error} />
        </form>
    );
}
