import { focusManager, MutationCache, notifyManager, QueryClient } from '@tanstack/react-query';
import { Refused } from '../../shared/refused.ts';

// What was pressed is drawn at once, before the browser shows a switch as it was for a moment.
notifyManager.setScheduler(queueMicrotask);

// The agent works while the viewer is in another window, which may leave this one in sight: no change of visibility.
focusManager.setEventListener((onFocus) => {
    const tell = () => onFocus();
    addEventListener('focus', tell);
    return () => removeEventListener('focus', tell);
});

// The server is on this computer: a browser that takes itself to be offline still reaches it.
const networkMode = 'always';

export const queryClient = new QueryClient({
    defaultOptions: {
        // Nothing gets old by itself: the server says when the course changed.
        queries: { networkMode, retry: false, staleTime: Number.POSITIVE_INFINITY },
        mutations: { networkMode },
    },
    mutationCache: new MutationCache({
        // What was refused is said on the page. Anything else is a fault of the page.
        onError: (error) => error instanceof Refused || console.error(error),
    }),
});
