import type { Speech } from '../spoken.ts';

// A speech model reads these badly or not at all: some make no sound, and a text of nothing else stops the voice.
const UNSPEAKABLE_SIGN = /[_{}<>=|\\/#[\]()*&`@^~$]|--|::|\?\?|\?\.|\.\.\./;

export function createSpeechCheck({ toSpoken, findMisreadWords }: Speech) {
    const named = new Set<string>();
    return (say: string, { hasSecret }: { hasSecret: boolean }): string[] => {
        const spoken = toSpoken(say);
        const sign = spoken.match(UNSPEAKABLE_SIGN)?.[0];
        // A word of a sentence with a secret could give it back.
        const misread = hasSecret ? [] : findMisreadWords(spoken).filter((word) => !named.has(word));
        for (const word of misread) named.add(word);
        return [
            ...(sign ? [`say contains "${sign}"; write it as it is spoken and put the written form in "show"`] : []),
            ...(misread.length ? [describeMisread(misread)] : []),
        ];
    };
}

const describeMisread = (words: string[]): string =>
    `the voice may misread ${words.map((word) => `"${word}"`).join(', ')}; write it as it is spoken, or give it a spoken form in "spoken" of course.json`;
