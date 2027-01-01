import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { z } from 'zod';
import { DOCUMENTS, type DocumentName, type DocumentOf, type Documents } from '../../shared/course/documents.ts';
import { DocumentChanged, MadeByNewerTool } from '../../shared/refused.ts';
import { toCurrentFormat, withFormatNumber } from '../../shared/stored.ts';
import { withCourseLock } from '../files/lock.ts';
import { readJson } from '../files/read.ts';
import { writeJson } from '../files/write.ts';
import { parseOrRefuse } from '../parse.ts';
import type { Course } from './course.ts';

const documentFile = (course: Course, name: DocumentName) => join(course.dir, DOCUMENTS[name].file);

/** Empty when there is no such file. */
export function documentRevision(course: Course, name: DocumentName): string {
    const file = documentFile(course, name);
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return '';
    return createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 12);
}

/** The schema trims texts and fills in defaults, so its result is used and never the value as it came. */
const parseDocument = <Name extends DocumentName>(name: Name, value: unknown) =>
    parseOrRefuse(DOCUMENTS[name].schema as z.ZodType, value, `${DOCUMENTS[name].file}: `) as DocumentOf<Name>;

export function readDocument<Name extends DocumentName>(course: Course, name: Name): DocumentOf<Name> | null {
    const file = documentFile(course, name);
    if (!existsSync(file)) return null;
    const stored = readJson(file, DOCUMENTS[name].file);
    return parseDocument(name, toCurrentFormat(name, stored, `${DOCUMENTS[name].file}: `));
}

/** For whoever can go on without it: the check of the course says what is wrong with it. */
export function readReadableDocument<Name extends DocumentName>(course: Course, name: Name): DocumentOf<Name> | null {
    try {
        return readDocument(course, name);
    } catch {
        return null;
    }
}

/** Writing over a document of a newer version would lose what this version does not know. */
function assertNotNewer(course: Course, name: DocumentName): void {
    try {
        readDocument(course, name);
    } catch (error) {
        if (error instanceof MadeByNewerTool) throw error;
    }
}

export function writeDocument(course: Course, name: DocumentName, value: unknown): void {
    const whole = parseDocument(name, value);
    assertNotNewer(course, name);
    mkdirSync(dirname(documentFile(course, name)), { recursive: true });
    writeJson(documentFile(course, name), withFormatNumber(name, whole));
}

/** Refused when the writer read an older revision: page and agent both write the plan, and no change may be lost. */
export function replaceDocument(course: Course, name: DocumentName, revision: string, value: unknown): string {
    return withCourseLock(course.dir, () => {
        if (revision !== documentRevision(course, name))
            throw new DocumentChanged(
                `${DOCUMENTS[name].file} was changed in the meantime: read it again and make the change again`,
            );
        writeDocument(course, name, value);
        return documentRevision(course, name);
    });
}

type ReadDocuments = {
    documents: Documents;
    errors: string[];
    madeByNewerTool: string[];
};

export function readDocuments(course: Course): ReadDocuments {
    const documents: Documents = {};
    const errors: string[] = [];
    const madeByNewerTool: string[] = [];
    for (const name of Object.keys(DOCUMENTS) as DocumentName[]) {
        try {
            // The compiler cannot follow in a loop that each name has its own kind of document.
            (documents as Record<string, unknown>)[name] = readDocument(course, name);
        } catch (error) {
            documents[name] = null;
            (error instanceof MadeByNewerTool ? madeByNewerTool : errors).push((error as Error).message);
        }
    }
    return { documents, errors, madeByNewerTool };
}
