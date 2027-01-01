import { existsSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

const gitFolder = (target: string) => lstatSync(join(target, '.git'), { throwIfNoEntry: false });

/** Also when it is a link that leads nowhere: then git says nothing, and the disk holds what git ignores too. */
export const hasGitFolder = (target: string): boolean => gitFolder(target) !== undefined;

/** Why git is not asked: in the container it could be led into the repository of another course. */
export function findForeignGitFolder(target: string): string | undefined {
    if (gitFolder(target)?.isSymbolicLink()) return 'its .git is a link, which is not followed';
    if (existsSync(join(target, '.git', 'commondir')))
        return 'its .git is part of another repository, which is not followed';
}
