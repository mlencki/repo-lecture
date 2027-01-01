// The code as the agent understood it, a page at a time beside its contents. Every statement names where it was read,
// and that is also what puts it on the page of its module.

import type { CodeMap } from '../../shared/course/modules.ts';
import { useCourse } from '../data/course.ts';
import { useRequestWork } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { ViewHeader } from '../ui/ViewHeader.tsx';
import { Contents } from './Contents.tsx';
import { ModulePage } from './ModulePage.tsx';
import { Overview } from './Overview.tsx';
import { isTopic, TOPICS } from './topics.tsx';

/** `place` is a page as the address names it: a module, or a topic with the number of the thing to open there. */
export function CodeView({ place }: { place: string }) {
    const { map } = useCourse().documents;
    if (!map) return <NotRead />;
    const [name, number] = place.split('/');
    const module = map.modules.find(({ id }) => id === name);
    const page = module || isTopic(name) ? name : '';
    return (
        <div className="d-grid items-start justify-center gap-x-12 gap-y-3 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,48rem)]">
            <Contents map={map} page={page} />
            {/* Each page opens at its top, and with its own journey open. */}
            <div className="flex min-w-0 flex-col gap-8 pt-6" key={place}>
                {module && <ModulePage map={map} module={module} />}
                {isTopic(page) && <TopicPage page={page} map={map} number={Number(number)} />}
                {page === '' && <Overview map={map} />}
            </div>
        </div>
    );
}

function TopicPage({ page, map, number }: { page: keyof typeof TOPICS; map: CodeMap; number: number }) {
    return (
        <>
            <h1>{TOPICS[page].title}</h1>
            {TOPICS[page].show(map, number)}
        </>
    );
}

function NotRead() {
    const request = useRequestWork();
    return (
        <div className="mx-auto max-w-text pt-6">
            <ViewHeader
                title="The code"
                lead="Your agent has not read the code yet."
                actions={
                    <ActionButton action={request} onPress={() => request.mutate({ kind: 'refresh-map' })}>
                        Read the code
                    </ActionButton>
                }
            />
        </div>
    );
}
