// Readers never see half a file.
import { randomBytes } from 'node:crypto';
import { renameSync, rmSync, writeFileSync } from 'node:fs';

export function writeFileAtomically(file: string, text: string): void {
    const aside = `${file}.${process.pid}-${randomBytes(3).toString('hex')}.tmp`;
    try {
        writeFileSync(aside, text);
        renameSync(aside, file);
    } catch (error) {
        rmSync(aside, { force: true });
        throw error;
    }
}

export const writeJson = (file: string, value: unknown): void =>
    writeFileAtomically(file, `${JSON.stringify(value, null, 4)}\n`);
