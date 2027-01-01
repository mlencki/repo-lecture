import type { CheckResult } from '../../check-result.ts';
import { collectTexts, findSecret, PRIVATE_KEY } from '../../target/secrets.ts';
import type { Speech } from '../spoken.ts';
import { type RuleInput, segmentName } from './rule.ts';
import { checkScene } from './scenes.ts';
import { createSpeechCheck } from './speech.ts';

export function checkSegments(input: RuleInput, speech: Speech): CheckResult[] {
    const findSpeechWarnings = createSpeechCheck(speech);
    return input.lesson.segments.map((segment, index) => {
        const scene = checkScene(input, index);
        const secret = scene.hasPrivateKey
            ? PRIVATE_KEY
            : findSecret([...collectTexts(segment), ...scene.drawn].join('\n'));
        const errors = secret
            ? [...scene.errors, `what is said or shown looks like a secret (${secret})`]
            : scene.errors;
        const warnings = [...scene.warnings, ...findSpeechWarnings(segment.say, { hasSecret: secret !== null })];
        const inSegment = (problem: string) => `${segmentName(index)}: ${problem}`;
        return { errors: errors.map(inSegment), warnings: warnings.map(inSegment) };
    });
}
