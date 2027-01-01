import { z } from 'zod';
import { arrange, type Graph, tooLarge } from './graph.ts';

export const ID = /^[a-z0-9-]{1,20}$/;
export const ID_WORDS = 'up to 20 lowercase letters, digits and hyphens';
export const id = z.string().regex(ID, 'a short name of lowercase letters, digits and hyphens');

type Path = (string | number)[];

function rulesOf(context: z.RefinementCtx) {
    const issue = (message: string, ...path: Path): void => context.addIssue({ code: 'custom', message, path });
    return {
        issue,
        unique(names: string[], path: Path, field = 'id') {
            for (const [index, name] of names.entries())
                if (names.indexOf(name) !== index) issue(`"${name}" is used twice`, ...path, index, field);
        },
        /** A name that is none of the ones that exist. `what` says what they are: "node", "state". */
        known(name: string | undefined, names: string[], what: string, ...path: Path) {
            if (name !== undefined && !names.includes(name)) issue(`there is no ${what} "${name}"`, ...path);
        },
        /** A place in a list, counted from 1, that is after its end. */
        counted(place: number | undefined, count: number, what: string, ...path: Path) {
            if (place !== undefined && place > count) issue(`there is no such ${what}`, ...path);
        },
        /** A graph too large to read. Called last: only one whose names all exist can be laid out. */
        readable(graph: Graph) {
            const large = context.issues.length === 0 && tooLarge(arrange(graph));
            if (large) issue(large);
        },
        hasIssues: () => context.issues.length > 0,
    };
}
export type Rules = ReturnType<typeof rulesOf>;

export const rules =
    <Scene>(check: (scene: Scene, rules: Rules) => void) =>
    (scene: Scene, context: z.RefinementCtx): void =>
        check(scene, rulesOf(context));
