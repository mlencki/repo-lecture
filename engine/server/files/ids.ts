import { randomBytes } from 'node:crypto';

let lastTime = 0;

/** Sorts by age, and two made in one moment still differ. */
export function createId(): string {
    lastTime = Math.max(Date.now(), lastTime + 1);
    return `${lastTime.toString(36)}-${randomBytes(3).toString('hex')}`;
}
