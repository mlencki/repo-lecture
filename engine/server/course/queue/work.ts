import { existsSync, utimesSync } from 'node:fs';
import { z } from 'zod';
import { Request } from '../../../shared/course/requests.ts';
import { Refused } from '../../../shared/refused.ts';
import { withCourseLock } from '../../files/lock.ts';
import { readJson } from '../../files/read.ts';
import { parseOrRefuse } from '../../parse.ts';
import { refuseSecret } from '../../target/secrets.ts';
import { assertResultExists } from '../completion.ts';
import type { Course } from '../course.ts';
import { requestNextStep } from './add.ts';
import { removeObsoleteRequests } from './cancel.ts';
import { moveRequest, readRequests, requestFile, writeRequest } from './request-files.ts';
import { claimableRequests } from './rules.ts';

/** `<id>.<attempt>`: when a request went to another agent, the ticket of the first is refused by its old attempt. */
export type Ticket = string;
export type ClaimedRequest = Request & { ticket: Ticket };

export function claimNextRequest(course: Course): ClaimedRequest | null {
    return withCourseLock(course.dir, () => {
        removeObsoleteRequests(course);
        const [next] = claimableRequests(readRequests(course));
        if (!next) return null;
        const { state, quiet: _quiet, doing: _doing, ...request } = next;
        const attempt = (request.attempt ?? 0) + 1;
        const started = new Date().toISOString();
        const begun = request.begun ?? request.started ?? started;
        return {
            ticket: `${request.id}.${attempt}`,
            ...moveRequest(course, state, 'working', { ...request, attempt, begun, started }),
        };
    });
}

export function requestForTicket(course: Course, ticket: Ticket): Request {
    const [, id, attempt] = ticket.match(/^([a-z0-9-]+)\.(\d+)$/) ?? [];
    if (!id) throw new Refused(`${ticket} is not a ticket: queue take prints one`);
    const file = requestFile(course, 'working', id);
    if (!existsSync(file))
        throw new Refused(
            'this request is no longer yours: the viewer stopped it, or it was closed. Leave it and take the next',
        );
    const request = { ...parseOrRefuse(Request, readJson(file, `the request ${id}`)), id };
    if (request.attempt !== Number(attempt))
        throw new Refused('this request is no longer yours: another agent took it over. Leave it and take the next');
    return request;
}

export function keepAlive(course: Course, ticket: Ticket): void {
    const { id } = requestForTicket(course, ticket);
    utimesSync(requestFile(course, 'working', id), new Date(), new Date());
}

export function reportProgress(course: Course, ticket: Ticket, doing: string): Request {
    return withCourseLock(course.dir, () => {
        const request = requestForTicket(course, ticket);
        const line = refuseSecret(doing, 'what was said').trim().slice(0, 200);
        return writeRequest(course, 'working', parseOrRefuse(Request, { ...request, doing: line }));
    });
}

export function askViewer(course: Course, ticket: Ticket, question: string): Request {
    return withCourseLock(course.dir, () => {
        const { doing: _doing, answer: _answer, ...request } = requestForTicket(course, ticket);
        return moveRequest(course, 'working', 'asking', {
            ...request,
            question: parseOrRefuse(z.string().trim().min(1).max(1000), refuseSecret(question, 'the question')),
        });
    });
}

export function answerAgentQuestion(course: Course, id: string, answer: string): Request {
    return withCourseLock(course.dir, () => {
        const asking = readRequests(course).find((request) => request.id === id && request.state === 'asking');
        if (!asking) throw new Refused('this question is no longer open');
        const { state, ...request } = asking;
        return moveRequest(course, state, 'waiting', {
            ...request,
            answer: parseOrRefuse(z.string().trim().min(1).max(2000), answer),
        });
    });
}

export function closeRequest(course: Course, ticket: Ticket, state: 'done' | 'failed', reason?: string): Request {
    return withCourseLock(course.dir, () => {
        const { doing: _doing, ...request } = requestForTicket(course, ticket);
        if (state === 'done') assertResultExists(course, request);
        const closed = moveRequest(course, 'working', state, {
            ...request,
            ended: new Date().toISOString(),
            reason: reason ? refuseSecret(reason, 'the reason') : undefined,
        });
        if (state === 'done') requestNextStep(course);
        return closed;
    });
}
