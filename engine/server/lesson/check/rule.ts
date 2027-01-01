import type { Lesson } from '../../../shared/lesson/schema.ts';
import type { TargetReader } from './target-reader.ts';

export type RuleInput = {
    lesson: Lesson;
    target: TargetReader;
    disabledScenes: string[];
    isEvidenceAdvised: boolean;
};

export const segmentName = (index: number): string => `segment ${index + 1}`;
