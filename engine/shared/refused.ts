// A refusal is an answer, written for whoever asked. Any other error is a fault of the tool or of the computer.

export type Trouble = 'newer' | 'moved';

export class Refused extends Error {
    trouble?: Trouble;
}

export class TargetMissing extends Refused {
    trouble = 'moved' as const;
}

export class NoCourse extends Refused {}

export class SeveralCourses extends Refused {}

export class MadeByNewerTool extends Refused {
    trouble = 'newer' as const;
    constructor(prefix = '') {
        super(`${prefix}made with a newer version of repo-lecture`);
    }
}

export class Damaged extends Refused {}

export class DocumentChanged extends Refused {}

export const reasonOf = (error: unknown): string => (error as Error).message.split('\n')[0];
