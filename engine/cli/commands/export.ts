import { relative } from 'node:path';
import { type Command, InvalidArgumentError } from '@commander-js/extra-typings';
import { chosenCourse } from '../course.ts';

function parseFramesPerSecond(text: string): number {
    const fps = Number(text);
    if (!(fps >= 1 && fps <= 60)) throw new InvalidArgumentError('It is a number from 1 to 60.');
    return fps;
}

function createProgressPrinter(): (done: number, of: number) => void {
    let printedTenth = 0;
    return (done, of) => {
        const tenth = Math.floor((10 * done) / of);
        if (tenth <= printedTenth) return;
        printedTenth = tenth;
        console.error(`${tenth * 10}%`);
    };
}

export function addExport(program: Command): void {
    program
        .command('export')
        .description('the lesson as a video, build/<id>/<id>.mp4; minutes for a long one')
        .argument('<id>')
        .option('--theme <name>', 'the colours of the page')
        .option('--fps <n>', 'pictures a second, 1 to 60', parseFramesPerSecond)
        .action(async (id, { theme, fps }) => {
            const { exportVideo } = await import('../../server/lesson/export.ts');
            const course = chosenCourse();
            const file = await exportVideo(course, id, { theme, fps, onFrame: createProgressPrinter() });
            console.log(relative(course.dir, file));
        });
}
