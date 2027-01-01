import { HTTPException } from 'hono/http-exception';
import { DocumentChanged, NoCourse, Refused, reasonOf } from '../../shared/refused.ts';

export function statusOf(error: unknown): 400 | 404 | 409 | 422 | 500 {
    if (error instanceof NoCourse) return 404;
    if (error instanceof DocumentChanged) return 409;
    if (error instanceof Refused) return 422;
    // Thrown for an unknown address, and by Hono for a body that is not JSON.
    if (error instanceof HTTPException) return error.status === 404 ? 404 : 422;
    // An address that cannot be decoded.
    if (error instanceof URIError) return 400;
    console.error(error);
    return 500;
}

export const describeProblem = (error: unknown) => ({
    error: reasonOf(error),
    trouble: error instanceof Refused ? error.trouble : undefined,
});
