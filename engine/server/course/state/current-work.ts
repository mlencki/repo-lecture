import { isOpen, type QueuedRequest, type RequestState } from '../../../shared/course/requests.ts';
import type { CurrentWork } from '../../../shared/course/state.ts';
import { claimableRequests } from '../queue/rules.ts';

const MOST_ACTIVE_FIRST: Record<RequestState, number> = { working: 0, asking: 1, waiting: 2, failed: 3, done: 4 };

/** Open work first, then the last failure, unless something was made after it. */
export function findCurrentWork(
    queue: QueuedRequest[],
    isAbout: (request: QueuedRequest) => boolean,
    madeAtMs = 0,
): CurrentWork | undefined {
    const requests = queue.filter(isAbout);
    const [open] = requests.filter(isOpen).toSorted((a, b) => MOST_ACTIVE_FIRST[a.state] - MOST_ACTIVE_FIRST[b.state]);
    if (open?.state === 'waiting') return { ...open, before: countBefore(queue, open) };
    if (open) return open;
    const [last] = requests.toSorted((a, b) => (b.ended ?? '').localeCompare(a.ended ?? ''));
    return last?.state === 'failed' && Date.parse(last.ended ?? '') > madeAtMs ? last : undefined;
}

const countBefore = (queue: QueuedRequest[], { id }: QueuedRequest): number =>
    claimableRequests(queue).findIndex((request) => request.id === id);
