import type { QueuedRequest } from '../../../shared/course/requests.ts';
import type { AgentState } from '../../../shared/course/state.ts';
import { isAbandoned } from '../queue/rules.ts';

/** An agent with nothing to do runs a command every 100 seconds. */
const PRESENT_FOR_MS = 3 * 60_000;

export function describeAgent(queue: QueuedRequest[], lastSeenMs = 0): AgentState {
    const waiting = queue.filter(({ state }) => state === 'waiting').length;
    const asking = queue.find(({ state }) => state === 'asking');
    if (asking) return { is: 'asks', on: asking, waiting };
    const working = mostRecentlyActive(queue.filter(({ state }) => state === 'working'));
    if (working) return { is: isAbandoned(working) ? 'quiet' : 'works', on: working, waiting };
    return { is: Date.now() - lastSeenMs < PRESENT_FOR_MS ? 'ready' : 'away', waiting };
}

const mostRecentlyActive = (working: QueuedRequest[]): QueuedRequest | undefined =>
    working.toSorted((a, b) => (a.quiet ?? 0) - (b.quiet ?? 0))[0];
