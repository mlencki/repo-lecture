import type { Command } from '@commander-js/extra-typings';
import type { NamedCheckResult } from '../../server/lesson/check-lessons.ts';
import { chosenCourse } from '../course.ts';
import { printJson } from '../print.ts';

function printResult({ id, errors, warnings, segments }: NamedCheckResult): void {
    console.log(segments && !errors.length ? `${id}  ${segments} segments` : id);
    for (const error of errors) console.log(`  ERROR ${error}`);
    for (const warning of warnings) console.log(`  warning ${warning}`);
}

export function addCheck(program: Command): void {
    program
        .command('check')
        .description(
            'holds lessons against their schema and the target; no id means all, and the documents of the course with them',
        )
        .argument('[id...]')
        .option('--json', 'printed as JSON')
        .action(async (ids, { json }) => {
            const { checkAll, checkLessons } = await import('../../server/lesson/check-lessons.ts');
            const results = ids.length ? checkLessons(chosenCourse(), ids) : checkAll(chosenCourse());
            if (json) printJson(results);
            else for (const result of results) printResult(result);
            if (results.some(({ errors }) => errors.length)) process.exitCode = 1;
        });
}
