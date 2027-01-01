import { type UseMutationOptions, useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import type { InferRequestType } from 'hono/client';
import { type SwitchedKinds, withKindsSwitched } from '../../shared/course/kinds-off.ts';
import type { RequestInput } from '../../shared/course/requests.ts';
import { courseQuery, useCourse } from './course.ts';
import { keepAgreedPlan } from './kept-in-browser.ts';
import { answerOf, api } from './server.ts';
import { SITE, setWatchedHere } from './site.ts';

type NewNote = InferRequestType<typeof api.notes.$post>['json'];
type NewReply = InferRequestType<typeof api.replies.$put>['json'];
type VersionOfLesson = { lesson: string; version: number };

export const useRequestWork = () => useCourseAction((json: RequestInput) => answerOf(api.queue.$post({ json })));

export const useCancelRequest = () =>
    useCourseAction((id: string) => answerOf(api.queue[':id'].$delete({ param: { id } })));

export const useRequestMissingLessons = () => useCourseAction(() => answerOf(api.queue.rest.$post()));

export const useCancelMissingLessons = () => useCourseAction(() => answerOf(api.queue.rest.$delete()));

export const useAnswerAgent = () =>
    useCourseAction(({ request, text }: { request: string; text: string }) =>
        answerOf(api.queue[':id'].answer.$post({ param: { id: request }, json: { text } })),
    );

export const useAddNote = () => useCourseAction((json: NewNote) => answerOf(api.notes.$post({ json })));

export const useRemoveNote = () =>
    useCourseAction((id: string) => answerOf(api.notes[':id'].$delete({ param: { id } })));

/** Makes an older version of a lesson the newest one; answers its new number. */
export const useRestoreLesson = () =>
    useCourseAction(({ lesson, version }: VersionOfLesson) =>
        answerOf(api.lessons[':id'].restore.$post({ param: { id: lesson }, json: { version } })),
    );

/** Pressed twice quickly, the last press counts: they are sent one after another. */
export const useMarkWatched = () =>
    useCourseAction(
        async (json: { lesson: string; watched: boolean }) => {
            if (SITE) setWatchedHere(json.lesson, json.watched);
            else await answerOf(api.progress.$put({ json }));
        },
        { scope: { id: 'watched' } },
    );

export const useSaveProfile = () =>
    useCourseAction(({ about, revision }: { about: string; revision: string }) =>
        answerOf(api.profile.$put({ json: { version: revision, about } })),
    );

export const useSkipModule = () =>
    useCourseAction((json: { module: string; skipped: boolean }) => answerOf(api.programme.skipped.$put({ json })));

/** Goes back to a kept plan, which makes it the newest. The viewer agreed to it with that, and is not told of it as news. */
export function useRestorePlan() {
    const client = useQueryClient();
    const { id } = useCourse();
    return useCourseAction(async (version: number) => {
        const { newest } = await answerOf(api.programme.restore.$post({ json: { version } }));
        client.setQueryData(
            courseQuery.queryKey,
            (course) => course && { ...course, plans: [...course.plans, newest] },
        );
        keepAgreedPlan(id, newest);
    });
}

/** Keeps how an exercise was answered. A site forgets it with the page. */
export const useKeepReply = () =>
    useMutation({
        mutationFn: async (json: NewReply) => {
            if (!SITE) await answerOf(api.replies.$put({ json }));
        },
    });

const SWITCH_KINDS = ['switch kinds'];

export const useSwitchKinds = () =>
    useCourseAction((json: SwitchedKinds) => answerOf(api.scenes.$put({ json })), {
        mutationKey: SWITCH_KINDS,
        scope: { id: 'kinds' },
    });

/** The kinds of scene that are off, those included whose switch is still on its way to the server. */
export function useKindsOff(saved: string[]): string[] {
    const underWay = useMutationState({
        filters: { mutationKey: SWITCH_KINDS, status: 'pending' },
        select: ({ state }) => state.variables as SwitchedKinds,
    });
    return underWay.reduce(withKindsSwitched, saved);
}

/** Something the viewer does to the course. It is pending until the page shows the course as it is afterwards. */
function useCourseAction<Input = void, Answer = unknown>(
    mutationFn: (input: Input) => Promise<Answer>,
    options?: Pick<UseMutationOptions, 'mutationKey' | 'scope'>,
) {
    const client = useQueryClient();
    return useMutation({ ...options, mutationFn, onSettled: () => client.invalidateQueries(courseQuery) });
}
