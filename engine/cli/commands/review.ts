import { relative } from 'node:path';
import type { Command } from '@commander-js/extra-typings';
import type { Course } from '../../server/course/course.ts';
import { onHost } from '../../server/host.ts';
import type { OpenPoints, prepareReview } from '../../server/lesson/review.ts';
import { many } from '../../shared/format.ts';
import { Refused } from '../../shared/refused.ts';
import { chosenCourse } from '../course.ts';
import { readGivenText } from '../given-text.ts';

const countOpenPoints = ({ faults, unprovenSegments }: OpenPoints) =>
    [many(faults.length, 'fault'), ...(unprovenSegments.length ? [`${unprovenSegments.length} not known`] : [])].join(
        ', ',
    );

const toOneLine = (text: string) => text.replace(/\s+/g, ' ');

async function parseReviewerAnswer(argument: string): Promise<unknown> {
    const text = await readGivenText(argument);
    try {
        return JSON.parse(text);
    } catch (error) {
        throw new Refused(`the answer is not JSON: ${(error as Error).message}`);
    }
}

function describeReview(course: Course, id: string, { open, file }: ReturnType<typeof prepareReview>): string {
    const forReader = onHost(`courses/${course.id}/${relative(course.dir, file)}`);
    if (!open) return `${id}  not reviewed as it is now. For the reader: ${forReader}`;
    if (!open.faults.length && !open.unprovenSegments.length) return `${id}  reviewed as it is now, no fault`;
    return [
        ...open.faults.flatMap(({ n, place, severity, quote, wrong, file, lines, correction }) => [
            `segment ${n}, ${place}, ${severity}: "${toOneLine(quote)}"`,
            `  ${toOneLine(wrong)} (${file}, lines ${lines.join(' to ')})`,
            `  Say instead: ${toOneLine(correction)}`,
        ]),
        ...open.unprovenSegments.map((n) => `segment ${n}: the reader could not tell whether it is true`),
        `${id}  ${countOpenPoints(open)}. When it is corrected, or for a second reader: ${forReader}`,
    ].join('\n');
}

export function addReview(program: Command): void {
    program
        .command('review')
        .description(
            'what a reviewer found in a lesson as it is now, and a file for who reads it next. With --of and --answer, which that file gives, hands in what the reader answered',
        )
        .argument('<id>')
        .option('--of <mark>', 'the lesson as the reader was given it')
        .option('--answer <json>', 'what the reader answered')
        .action(async (id, { of, answer }, command) => {
            if ((of === undefined) !== (answer === undefined)) command.error('error: --of and --answer go together');
            const { recordReviewerAnswer, prepareReview } = await import('../../server/lesson/review.ts');
            const course = chosenCourse();
            if (of === undefined || answer === undefined)
                console.log(describeReview(course, id, prepareReview(course, id)));
            else
                console.log(
                    `kept, ${countOpenPoints(recordReviewerAnswer(course, id, of, await parseReviewerAnswer(answer)))}`,
                );
        });
}
