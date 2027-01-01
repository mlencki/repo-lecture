// What a kind may tell the tool about itself, beside its schema and `meta`: it exports `hooks` from its schema.ts.

import type { Film } from '../shared/lesson/film.ts';

/**
 * Lines of a file as a scene draws them, in a panel of this width. `rows` gives the first and the last line put on
 * the stage, of a file of so many: these are checked and kept in the film, and nothing else of the file.
 */
export type Excerpt = {
    file: string;
    lines: [number, number];
    width: number;
    rows(total: number): [number, number];
    /** Drawn only when the viewer opens it: a line too long for the panel is cut there, and the lesson does not stand on it. */
    extra?: true;
};

// The page loads the schemas too, so a hook never reaches for the disk or for git: it is handed what it may ask.

/** What the check of a lesson lets a scene ask. What is not shown is answered in words, for the author to read. */
export type Asked = {
    refusals(paths: string[], options?: { allowFolders: boolean }): string[];
    /** The lines of a file as the stage draws them, or why it is not shown. */
    linesOf(file: string): string[] | string;
    pictureRefusal(file: string): string | null;
    /** Every commit that touched a path; null when git knows nothing of it. */
    commitsOf(path: string): { hash: string; day: string }[] | null;
    codeIn(folder: string): string[];
    isEarlier(lesson: string): boolean;
};

/** What the making of a film lets a scene ask. The lesson has passed its check: what is not there throws. */
export type Source = {
    linesOf(file: string): string[];
    pictureOf(file: string): NonNullable<Film['pictures']>[string];
    historyOf(path: string): NonNullable<Film['histories']>[string] | null;
    mapOf(folder: string): NonNullable<Film['maps']>[string];
    titleOf(lesson: string): string | undefined;
};

export type Extras = Required<Pick<Film, 'earlier' | 'shapes' | 'uses' | 'pictures' | 'histories' | 'maps'>>;

export type Hooks<Scene> = {
    /** The excerpts of code it draws. The check holds them to the target and to their panel, and the lesson stands on them. */
    excerpts?(scene: Scene): Excerpt[];
    /** Code it draws that stands in no file, to be coloured as the code of `file` is. */
    written?(scene: Scene): { file: string; lines: string[] } | undefined;
    /** The things it lists that may light up one by one with the voice: those whose schema has `said`. */
    listed?(scene: Scene): { said?: string }[];
    /**
     * Whether it is the scene before it, moved on. Without this: when they are the same in all but `at`, `mark` and
     * `shown`.
     */
    continues?(scene: Scene, before: Scene): boolean;
    /** Whether the tool took all that it shows from the target itself: the lesson then has no lines to name for it. */
    measured?(scene: Scene): boolean;
    /** What is wrong with what it says of the target, beside its excerpts. */
    errors?(scene: Scene, asked: Asked): string[];
    /** What its author should look at again. */
    warnings?(scene: Scene, asked: Asked): string[];
    /** Puts what it needs into the film, unless it is there. */
    film?(scene: Scene, extras: Extras, source: Source): void;
};
