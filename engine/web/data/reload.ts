// An open page goes on with the code it was opened with. After an update of the tool it loads again by itself, as soon
// as that takes nothing from the viewer.
import { useEffect } from 'react';
import { queryClient } from './query-client.ts';
import { SITE } from './site.ts';

/** Put in by the compiler; empty while the tool is worked on, when the compiler itself has the page load again. */
declare const PAGE_VERSION: string;

const LOOK_EVERY_MS = 1000;
const TEXT_FIELD = 'textarea, input:not([type])';

let servedVersion = PAGE_VERSION;
let holds = 0;

/** Every answer of the server names the version of the page it serves now. */
export function noteServedVersion({ headers }: Response): void {
    servedVersion = headers.get('page-version') ?? servedVersion;
}

/** Keeps the page from loading again while something would be lost with it. */
export function useHoldReload(isHeld: boolean): void {
    useEffect(() => {
        if (!isHeld) return;
        holds++;
        return () => {
            holds--;
        };
    }, [isHeld]);
}

const isBehind = () => servedVersion !== PAGE_VERSION;
const isTyping = () => document.hasFocus() && Boolean(document.activeElement?.matches(TEXT_FIELD));
const isFree = () => holds === 0 && queryClient.isMutating() === 0 && !isTyping();

async function reloadWhenFree(): Promise<void> {
    if (!isBehind() || !isFree()) return;
    // The server may be away again by now, and a page that loads then is lost.
    const answer = await fetch(location.pathname).catch(() => null);
    if (!answer?.ok) return;
    noteServedVersion(answer);
    if (isBehind() && isFree()) location.reload();
}

export function startReloading(): void {
    if (!SITE && PAGE_VERSION) setInterval(reloadWhenFree, LOOK_EVERY_MS);
}
