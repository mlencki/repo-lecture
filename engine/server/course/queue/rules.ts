import type { QueuedRequest, Request } from '../../../shared/course/requests.ts';

export const isSameRequest = (a: Partial<Request>, b: Partial<Request>): boolean =>
    a.kind === b.kind && a.lesson === b.lesson && a.module === b.module && a.note === b.note;

export function mergeRequest(
    { state: _state, quiet: _quiet, ...waiting }: QueuedRequest,
    { comment, isBulk }: { comment?: string; isBulk: boolean },
): Request {
    return {
        ...waiting,
        rest: (waiting.rest && isBulk) || undefined,
        comment: appendComment(waiting.comment, comment) || undefined,
    };
}

function appendComment(before = '', comment = ''): string {
    if (`\n${before}\n`.includes(`\n${comment}\n`)) return before;
    return [before, comment].filter(Boolean).join('\n');
}

export const ABANDONED_AFTER_MINUTES = 15;

export const isAbandoned = ({ quiet = 0 }: QueuedRequest): boolean => quiet >= ABANDONED_AFTER_MINUTES;

export const claimableRequests = (queue: QueuedRequest[]): QueuedRequest[] =>
    queue
        .filter((request) => request.state === 'waiting' || (request.state === 'working' && isAbandoned(request)))
        .sort((a, b) => claimRank(a) - claimRank(b) || a.id.localeCompare(b.id));

/** The lowest goes first. */
function claimRank({ state, answer, kind, rest }: QueuedRequest): number {
    if (state === 'working' || answer) return 0;
    if (kind === 'answer-note') return 1;
    if (kind !== 'write-lesson') return 2;
    return rest ? 4 : 3;
}
