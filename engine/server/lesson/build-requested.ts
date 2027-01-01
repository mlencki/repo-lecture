import type { Film } from '../../shared/lesson/film.ts';
import { Refused } from '../../shared/refused.ts';
import { notReviewedMessage } from '../course/completion.ts';
import type { Course } from '../course/course.ts';
import { buildLesson } from './build.ts';
import { parseValidLesson } from './check.ts';
import { isReviewed } from './review.ts';

type Options = {
    voice?: string;
    silent?: boolean;
    /** Throws when the request is no longer this agent's. */
    keepAlive?(): Promise<unknown>;
};

/** What the viewer asked for must be reviewed; who builds a lesson by hand decides that themselves. */
export async function buildRequestedLesson(
    course: Course,
    id: string,
    options: Options,
): Promise<{ film: Film; version: number; reviewed: boolean }> {
    // Speaking takes minutes: the request must be this agent's before that, too.
    await options.keepAlive?.();
    const valid = parseValidLesson(course, id);
    let reviewed = false;
    const assertReviewed = () => {
        reviewed = isReviewed(course, id, valid.text);
        if (options.keepAlive && !reviewed) throw new Refused(notReviewedMessage(id));
    };
    assertReviewed();
    // And again at the end: the code it shows may have been changed while it was spoken.
    const built = await buildLesson(course, id, { ...options, valid, assertPublishable: assertReviewed });
    return { ...built, reviewed };
}
