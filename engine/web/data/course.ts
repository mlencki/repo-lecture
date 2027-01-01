import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import type { CourseState } from '../../shared/course/state.ts';
import { answerOf, api } from './server.ts';
import { SITE, watchedHere } from './site.ts';

export const courseQuery = queryOptions({ queryKey: ['course'], queryFn: readCourse });

async function readCourse(): Promise<CourseState> {
    const course: CourseState = await answerOf(api.state.$get());
    if (!SITE) return course;
    const watched = watchedHere();
    return { ...course, lessons: course.lessons.map((lesson) => ({ ...lesson, watched: watched[lesson.id] })) };
}

/** The course of this page, for what stands inside `CoursePage`: there it was read already. */
export const useCourse = (): CourseState => useSuspenseQuery(courseQuery).data;
