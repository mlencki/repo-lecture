// Node reads this to check lessons and to write the catalogue; index.ts pairs each kind with what draws it.
import { z } from 'zod';
import { KINDS as BY_NAME } from './generated/kinds.ts';
import type { Excerpt, Hooks } from './hooks.ts';
import { GROUPS, type Meta } from './meta.ts';

const groupOf = ([, { meta }]: [string, { meta: Pick<Meta<unknown>, 'group'> }]) => GROUPS.indexOf(meta.group);
/** In the order of the catalogue: group by group, and by name within a group. */
export const KINDS = Object.fromEntries(
    Object.entries(BY_NAME).sort((one, other) => groupOf(one) - groupOf(other)),
) as typeof BY_NAME;

type Schema = (typeof KINDS)[keyof typeof KINDS]['schema'];
// The union is of the schemas of KINDS, whatever they are: the cast only says that there is at least one.
export const Scene = z.discriminatedUnion(
    'type',
    Object.values(KINDS).map((kind) => kind.schema) as [Schema, ...Schema[]],
);
export type Scene = z.infer<typeof Scene>;
export type SceneOf<Kind extends Scene['type']> = Extract<Scene, { type: Kind }>;

/** What a kind of scene tells of itself; nothing for a kind that has nothing to tell. */
export function hooksOf<One extends Scene>(scene: One): Hooks<One> {
    // KINDS pairs each kind with the hooks for that kind; the compiler cannot follow the pairing here.
    const kind = KINDS[scene.type] as { hooks?: Hooks<One> };
    return kind.hooks ?? {};
}

export const excerptsOf = (scene: Scene): Excerpt[] => hooksOf(scene).excerpts?.(scene) ?? [];
