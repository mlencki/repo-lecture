import type { HTMLAttributes } from 'react';

/**
 * With `press` a button, and without it the same thing as a plain box. `label` names it for whoever does not see it.
 */
export function Press({ press, label, ...rest }: { press?: () => void; label?: string } & HTMLAttributes<HTMLElement>) {
    return press ? <button type="button" aria-label={label} onClick={press} {...rest} /> : <div {...rest} />;
}
