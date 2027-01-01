import { Refused } from '../../shared/refused.ts';
import { Unreachable } from '../data/server.ts';
import { describeRefusal } from './status.ts';

export function ActionError({ error }: { error: Error | null }) {
    if (!error) return null;
    return (
        <span className="text-sm text-warm" role="alert">
            {describeError(error)}
        </span>
    );
}

function describeError(error: Error): string {
    if (error instanceof Unreachable) return 'repo-lecture could not be reached: nothing was changed.';
    return error instanceof Refused ? describeRefusal(error) : 'Something went wrong on this page. Try again.';
}
