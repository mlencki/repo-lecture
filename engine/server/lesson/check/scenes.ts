import { filesOf } from '../../../scenes/picture/schema.ts';
import { hooksOf, KINDS, type Scene } from '../../../scenes/schemas.ts';
import { resolveCues } from '../../../shared/lesson/cues.ts';
import { type CheckedExcerpts, checkExcerpts } from './excerpts.ts';
import type { RuleInput } from './rule.ts';
import type { TargetReader } from './target-reader.ts';

export type CheckedScene = CheckedExcerpts & { warnings: string[] };

export function checkScene({ lesson, target, disabledScenes }: RuleInput, index: number): CheckedScene {
    const { scene, say } = lesson.segments[index];
    if (!scene) return { errors: [], warnings: [], drawn: [], hasPrivateKey: false };
    const excerpts = checkExcerpts(scene, target);
    const errors = [
        disabledScenes.includes(scene.type) && `the viewer turned the scene ${scene.type} off for this course`,
        // The lesson stops at an exercise. An answer in the same segment would come before the viewer's own.
        KINDS[scene.type].meta.answer &&
            !isPictureKept(lesson.segments[index + 1]) &&
            `the scene ${scene.type} only asks: the next segment, without a scene, says the answer`,
        resolveCues(scene, say).problem,
        ...excerpts.errors,
        ...(hooksOf(scene).errors?.(scene, target) ?? []),
    ].filter((error) => typeof error === 'string');
    return {
        errors,
        warnings: hooksOf(scene).warnings?.(scene, target) ?? [],
        drawn: [...excerpts.drawn, ...readPicturesAsText(scene, target)],
        hasPrivateKey: excerpts.hasPrivateKey,
    };
}

const isPictureKept = (segment?: { scene?: Scene }): boolean => segment !== undefined && !segment.scene;

function readPicturesAsText(scene: Scene, target: TargetReader): string[] {
    if (scene.type !== 'picture') return [];
    return filesOf(scene).flatMap((file) => {
        const picture = target.pictureOf(file);
        return picture ? [Buffer.from(picture.data, 'base64').toString('utf8')] : [];
    });
}
