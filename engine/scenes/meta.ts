// What a scene says about itself, beside its schema. The catalogue an agent chooses from is written from this.

/** The groups of the catalogue, in its order: by what one wants to show, not by name. */
export const GROUPS = ['Opening and closing', 'Code', 'Data', 'Architecture', 'Teaching', 'Exercises'] as const;

export type Meta<Example> = {
    group: (typeof GROUPS)[number];
    question: string;
    use: string;
    avoid: string;
    /**
     * An exercise: its segment says only the question, and then the lesson waits for the viewer; a video shows the
     * answer.
     */
    asks?: true;
    /**
     * Its answer is told by the next segment, which has no scene and so keeps the exercise. The check holds a lesson
     * to that.
     */
    answer?: true;
    /** It asks what the viewer thinks: the reply is kept as a rating, and may be left out. */
    opinion?: true;
    /** It has no answer to show on request: the button under the picture then says "Skip". */
    skip?: true;
    example: Example;
};
