import { DOCUMENTS, type DocumentName } from '../../shared/course/documents.ts';
import type { Request, RequestInput } from '../../shared/course/requests.ts';
import { Refused } from '../../shared/refused.ts';
import { collectTexts, refuseSecret } from '../target/secrets.ts';
import type { Course } from './course.ts';
import { replaceDocument } from './documents.ts';
import { rewritePlan } from './plan.ts';
import { addRequest } from './queue/add.ts';

export function writeAgentDocument(course: Course, name: DocumentName, revision: string, value: unknown): string {
    if (name === 'progress') throw new Refused('progress.json is kept by the page and is not written from here');
    refuseSecret(collectTexts(value).join('\n'), DOCUMENTS[name].file);
    if (name === 'programme') return rewritePlan(course, revision, value);
    return replaceDocument(course, name, revision, value);
}

export function addAgentRequest(course: Course, input: RequestInput): Request {
    if ('comment' in input && input.comment) refuseSecret(String(input.comment), 'the comment');
    return addRequest(course, input);
}
