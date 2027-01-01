import type { Lesson } from '../../shared/lesson/schema.ts';
import { Refused } from '../../shared/refused.ts';
import { type CheckResult, mergeResults } from '../check-result.ts';
import type { Course } from '../course/course.ts';
import { readReadableDocument } from '../course/documents.ts';
import { findSecret } from '../target/secrets.ts';
import { checkEvidence } from './check/evidence.ts';
import { parseLesson } from './check/parse-lesson.ts';
import type { RuleInput } from './check/rule.ts';
import { checkSegments } from './check/segments.ts';
import { createTargetReader } from './check/target-reader.ts';
import { findMonotony, findTooManySketches } from './check/variety.ts';
import { findStaleExcerpts } from './freshness.ts';
import { readNarration } from './narration.ts';
import { createSpeech, type Speech } from './spoken.ts';

type LessonCheck = CheckResult & { text?: string; lesson?: Lesson };

export function checkLesson(course: Course, id: string): CheckResult {
    const { errors, warnings } = checkLessonText(course, id);
    return { errors, warnings };
}

export type ValidLesson = { text: string; lesson: Lesson };

export function parseValidLesson(course: Course, id: string, givenText?: string): ValidLesson {
    const { errors, text, lesson } = checkLessonText(course, id, { text: givenText });
    if (errors.length || text === undefined || !lesson) throw new Refused(errors[0]);
    return { text, lesson };
}

export function checkLessonText(
    course: Course,
    id: string,
    given: { text?: string; areAllScenesAllowed?: boolean } = {},
): LessonCheck {
    const { text, lesson, errors: parseErrors } = parseLesson(course, id, given.text);
    if (!lesson) return { errors: parseErrors, warnings: [] };
    // A damaged course file turns nothing off: the check of the course reports it.
    const settings = readReadableDocument(course, 'course');
    const input: RuleInput = {
        lesson,
        target: createTargetReader({ course, lessonId: id }),
        disabledScenes: given.areAllScenesAllowed ? [] : (settings?.without ?? []),
        isEvidenceAdvised: settings?.evidence === 'advise',
    };
    const speech = createSpeech(course);
    const result = mergeResults([
        { errors: findHeadProblems(lesson, id) },
        ...checkSegments(input, speech),
        { errors: findSecretInTitle(lesson) },
        checkEvidence(input),
        { errors: findTooManySketches(lesson), warnings: findMonotony(lesson) },
        { warnings: findOutdated(course, id, lesson, speech) },
    ]);
    return { ...result, text, lesson };
}

function findHeadProblems({ id: writtenId, segments }: Lesson, id: string): string[] {
    const problems: string[] = [];
    if (writtenId !== id) problems.push(`id: "${writtenId}" is not the name of the file`);
    if (!segments[0].scene) problems.push('segment 1: the first segment needs a scene');
    return problems;
}

function findSecretInTitle({ title, module }: Lesson): string[] {
    const secret = findSecret(`${title}\n${module}`);
    return secret ? [`the title or the module looks like a secret (${secret})`] : [];
}

function findOutdated(course: Course, id: string, lesson: Lesson, speech: Speech): string[] {
    const warnings: string[] = [];
    const excerpts = findStaleExcerpts(course, id);
    if (excerpts.length)
        warnings.push(
            `the target changed since the film was made: ${excerpts.join(', ')}; write what is no longer true again, and build it`,
        );
    if (readNarration(course, lesson, speech) === 'stale')
        warnings.push(
            `the narration was made from other texts or rests, or by another voice: lecture build ${id} speaks it again`,
        );
    return warnings;
}
