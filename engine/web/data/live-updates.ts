import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { courseQuery } from './course.ts';
import { eventsAddress } from './server.ts';
import { SITE } from './site.ts';

export function useLiveUpdates(): void {
    const client = useQueryClient();
    useEffect(() => {
        if (SITE) return;
        const refresh = async () => {
            // A first reading that is under way would be joined, and may have begun before the change. A later one is begun
            // anew without this, and whoever waits for it goes on waiting.
            if (!client.getQueryData(courseQuery.queryKey)) await client.cancelQueries(courseQuery);
            await client.invalidateQueries(courseQuery);
        };
        let stop: (() => void) | undefined;
        // A browser opens about six connections to a server for all its tabs together, and a stream holds one: only a
        // page that is looked at has a stream.
        const follow = () => {
            stop?.();
            stop = document.hidden ? undefined : listen(refresh);
        };
        follow();
        document.addEventListener('visibilitychange', follow);
        return () => {
            document.removeEventListener('visibilitychange', follow);
            stop?.();
        };
    }, [client]);
}

function listen(refresh: () => void): () => void {
    const events = new EventSource(eventsAddress());
    // The stream says hello each time it is opened, also after it was down: what changed before that was not told.
    events.addEventListener('hello', refresh);
    events.addEventListener('changed', refresh);
    // A browser opens the stream again by itself; the reading that fails meanwhile is what says that the server is gone.
    events.addEventListener('error', refresh);
    return () => events.close();
}
