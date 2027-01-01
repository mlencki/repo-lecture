import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ListedCourse } from '../../shared/course/state.ts';
import { forgetCourse } from './kept-in-browser.ts';
import { answerOf, api } from './server.ts';

const RETRY_AFTER_MS = 3000;

const coursesQuery = queryOptions({
    queryKey: ['courses'],
    queryFn: (): Promise<ListedCourse[]> => answerOf(api.courses.$get()),
    refetchOnWindowFocus: 'always',
    refetchInterval: ({ state }) => state.status === 'error' && RETRY_AFTER_MS,
});

export const useCourses = () => useQuery(coursesQuery);

export function useDeleteCourse() {
    const client = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => answerOf(api.courses[':id'].$delete({ param: { id: encodeURIComponent(id) } })),
        onSuccess(_answer, id) {
            forgetCourse(id);
            // It is gone from the page also when the list cannot be read again.
            client.setQueryData(coursesQuery.queryKey, (courses) => courses?.filter((course) => course.id !== id));
            return client.invalidateQueries(coursesQuery);
        },
    });
}
