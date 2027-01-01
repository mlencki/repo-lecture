// Somebody who did not write the lesson reads it against the code. The answer holds only for what they read.
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { outside, stageLines } from '../../scenes/code/layout.ts';
import { excerptsOf, hooksOf } from '../../scenes/schemas.ts';
import { Lesson } from '../../shared/lesson/schema.ts';
import { type Fault, ReviewerAnswer } from '../../shared/lesson/verdicts.ts';
import { Refused } from '../../shared/refused.ts';
import { toCurrentFormat } from '../../shared/stored.ts';
import type { Course } from '../course/course.ts';
import { readJson } from '../files/read.ts';
import { writeFileAtomically, writeJson } from '../files/write.ts';
import { parseOrRefuse } from '../parse.ts';
import { readTargetText } from '../target/read-file.ts';
import { parseValidLesson } from './check.ts';
import { createExtras, createFilmSource } from './film/target-source.ts';
import { createExcerptHasher } from './freshness.ts';
import { describeReview } from './review/describe-review.ts';

export type OpenPoints = {
    faults: Fault[];
    unprovenSegments: number[];
};

const StoredAnswer = ReviewerAnswer.extend({ mark: z.string() });

const answerFile = (course: Course, id: string) => join(course.draftsDir, id, 'review.json');

/** `open` is undefined when nobody read the lesson as it is now. */
export function prepareReview(course: Course, id: string): { open?: OpenPoints; file: string } {
    const { lesson } = parseValidLesson(course, id);
    const answer = readCurrentAnswer(course, id, lesson);
    const file = join(course.draftsDir, id, 'to-review.md');
    mkdirSync(join(course.draftsDir, id), { recursive: true });
    writeFileAtomically(file, describeReview(course, lesson, reviewedHash(course, lesson)));
    return { open: answer && findOpenPoints(answer), file };
}

/** `hash` names what the reviewer read: refused when the lesson was changed since. */
export function recordReviewerAnswer(course: Course, id: string, hash: string, value: unknown): OpenPoints {
    const answer = parseOrRefuse(ReviewerAnswer, value, 'the answer: ');
    const { lesson } = parseValidLesson(course, id);
    if (reviewedHash(course, lesson) !== hash)
        throw new Refused(
            `${id} was changed after it was given to the reviewer: run lecture review ${id} and have it read again`,
        );
    const problem = findAnswerProblem(course, answer, lesson.segments.length);
    if (problem) throw new Refused(problem);
    writeJson(answerFile(course, id), { mark: hash, ...answer });
    return findOpenPoints(answer);
}

export function isReviewed(course: Course, id: string, text: string): boolean {
    const lesson = parseOrRefuse(Lesson, toCurrentFormat('lesson', JSON.parse(text)));
    const answer = readCurrentAnswer(course, id, lesson);
    if (!answer) return false;
    const { faults, unprovenSegments } = findOpenPoints(answer);
    return !faults.length && !unprovenSegments.length;
}

function readCurrentAnswer(course: Course, id: string, lesson: Lesson): ReviewerAnswer | undefined {
    try {
        const stored = StoredAnswer.parse(readJson(answerFile(course, id), `the review of ${id}`));
        return stored.mark === reviewedHash(course, lesson) ? stored : undefined;
    } catch {
        return undefined;
    }
}

const findOpenPoints = ({ segments, faults }: ReviewerAnswer): OpenPoints => ({
    faults,
    unprovenSegments: segments
        .filter(({ say_true, picture_true }) => [say_true, picture_true].includes('cannot tell'))
        .map(({ n }) => n),
});

function reviewedHash(course: Course, { title, segments }: Lesson): string {
    const extras = createExtras();
    const source = createFilmSource(course);
    const hashExcerpt = createExcerptHasher(course.target);
    const excerpts = segments.flatMap(({ scene, evidence = [] }) => {
        if (scene) hooksOf(scene).film?.(scene, extras, source);
        const cited = evidence.flatMap((each) => ('file' in each ? [each] : []));
        return [...cited, ...(scene ? excerptsOf(scene) : [])].map(hashExcerpt);
    });
    const spoken = segments.map(({ pause: _pause, ...segment }) => segment);
    // Counted by the tool from the history: any commit changes the numbers, and none changes what is said.
    // Emptied and not left out, so that the reviews of lessons without them stay valid.
    const reviewed = JSON.stringify([title, spoken, excerpts, { ...extras, histories: {}, maps: {} }]);
    return createHash('sha1').update(reviewed).digest('hex').slice(0, 12);
}

function findAnswerProblem(
    course: Course,
    { segments, faults }: ReviewerAnswer,
    segmentCount: number,
): string | undefined {
    const numbers = segments.map(({ n }) => n).sort((a, b) => a - b);
    if (numbers.length !== segmentCount || numbers.some((n, index) => n !== index + 1))
        return `the lesson has ${segmentCount} segments: answer once for each`;
    const unproven = segments.find(
        (segment) => Object.values(segment).includes('no') && !faults.some(({ n }) => n === segment.n),
    );
    if (unproven)
        return `segment ${unproven.n} has a "no" and no fault: report the fault with its proof, or answer "cannot tell"`;
    for (const fault of faults) {
        if (!numbers.includes(fault.n)) return `there is no segment ${fault.n}`;
        const problem = findProofProblem(course, fault);
        if (problem) return `the proof of the fault in segment ${fault.n}: ${problem}`;
    }
    return undefined;
}

function findProofProblem(course: Course, { file, lines }: Fault): string | undefined {
    const { text, refused } = readTargetText(course.target, file);
    if (text === undefined) return refused;
    const [first, last = first] = lines;
    if (first < 1) return 'lines are counted from 1';
    return outside([first, last], file, stageLines(text).length) ?? undefined;
}
