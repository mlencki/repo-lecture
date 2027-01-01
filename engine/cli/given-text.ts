import { text } from 'node:stream/consumers';

/** `-` stands for standard input: a shell runs or replaces what looks like code in an argument. */
export async function readGivenText(argument: string): Promise<string> {
    if (argument !== '-') return argument;
    // A heredoc ends in a line break that is not part of the text.
    const read = (await text(process.stdin)).replace(/\r?\n$/, '');
    if (!read.trim()) throw new Error('the text is empty: - takes it from standard input');
    return read;
}
