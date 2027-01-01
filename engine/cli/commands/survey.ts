import type { Command } from '@commander-js/extra-typings';
import { chosenCourse } from '../course.ts';
import { printJson } from '../print.ts';

export function addSurvey(program: Command): void {
    program
        .command('survey')
        .description('reads the target and writes facts/: its files, its history, where to look, what it defines')
        .option('--json', 'printed as JSON')
        .action(async ({ json }) => {
            const { retiredProbes, survey } = await import('../../server/survey/survey.ts');
            const course = chosenCourse();
            const outcomes = survey(course);
            if (json) printJson(outcomes);
            else
                for (const { file, summary, error } of outcomes)
                    console.log(`facts/${file}  ${error ? `FAILED: ${error}` : summary}`);
            const probes = retiredProbes(course);
            if (probes.length)
                console.error(
                    `warning ${probes.join(', ')}: the survey no longer runs probes a course brings, and what they found is no longer in facts/. The files were left as they are. A rules file in rules/ of the course can take their place: skills/add-rules/SKILL.md`,
                );
            if (outcomes.some(({ error }) => error)) process.exitCode = 1;
        });
}
