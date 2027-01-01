import type { Command } from '@commander-js/extra-typings';
import { chosenCourse } from '../course.ts';

export function addOutline(program: Command): void {
    program
        .command('outline')
        .description(
            'what the files of the target at a path define: with lines and members, or shorter when that is too much to read at once',
        )
        .argument('<path...>')
        .option('--all', 'never shorter')
        .action(async (paths, { all }) => {
            const { outlineAt } = await import('../../server/survey/outline-at.ts');
            const { view, text } = outlineAt(chosenCourse(), paths, all);
            process.stdout.write(text);
            if (view !== 'digest')
                console.error(
                    'This is shortened. Ask for a smaller path, or with --all for every signature and member.',
                );
        });
}
