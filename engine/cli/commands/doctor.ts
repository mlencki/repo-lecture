import { statfsSync } from 'node:fs';
import type { Command } from '@commander-js/extra-typings';
import { openInstallation } from '../../server/course/installation.ts';
import { reasonOf } from '../../shared/refused.ts';

const GIGABYTE = 1e9;

function freeSpace(dir: string): string {
    try {
        const { bavail, bsize } = statfsSync(dir);
        return `${((bavail * bsize) / GIGABYTE).toFixed(1)} GB free`;
    } catch (error) {
        return reasonOf(error);
    }
}

/** The script `lecture` on the host adds the state of Docker and the last lines of the server. */
function printReport(env: NodeJS.ProcessEnv): void {
    console.log(`repo-lecture ${env.LECTURE_CODE || 'of an unknown version'}`);
    console.log(`Node ${process.version}`);
    console.log(`disk of the courses: ${freeSpace(env.LECTURE_COURSES || '/app/courses')}`);
    console.log(`disk of the speech model: ${freeSpace(env.LECTURE_MODELS || '/models')}`);
    const installation = openInstallation(env);
    for (const id of installation.ids())
        try {
            installation.open(id);
            console.log(`course ${id}: its repository is there`);
        } catch (error) {
            console.log(`course ${id}: ${reasonOf(error)}`);
            process.exitCode = 1;
        }
}

export function addDoctor(program: Command): void {
    program
        .command('doctor')
        .description(
            'what a report of a problem needs: versions, free disk, the repositories of the courses and, run from the host, the state of the container and its last lines',
        )
        .action(() => printReport(process.env));
}
