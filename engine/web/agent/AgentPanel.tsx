import { isOpen } from '../../shared/course/requests.ts';
import type { CourseState } from '../../shared/course/state.ts';
import { ago } from '../../shared/format.ts';
import { useCourse } from '../data/course.ts';
import { useCancelRequest, useRequestWork } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { SmallPrint, Status } from '../ui/Status.tsx';
import { agentStatus, describeRequest } from '../ui/status.ts';
import { ConnectAgent } from './ConnectAgent.tsx';

type Request = CourseState['queue'][number];

const SHOWN_AS_ENDED = 5;

const ROW = 'd-grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-t border-rule py-2';

export function AgentPanel() {
    const course = useCourse();
    const { text, note } = agentStatus(course);
    const { is, on } = course.agent;
    return (
        <>
            <h2 className="text-lg">{text}</h2>
            {note && <p className="whitespace-pre-line text-ink-muted">{note}</p>}
            {on?.state === 'working' && <StopButton request={on} />}
            {(is === 'away' || is === 'quiet') && <ConnectAgent />}
            <UpdateOffer />
            <OpenRequests requests={openRequests(course)} />
            <EndedRequests requests={endedRequests(course)} />
        </>
    );
}

/** What waits, after what other agents work on: the heading is about the first of those. */
function openRequests({ queue, agent }: CourseState): Request[] {
    const working = queue.filter(({ id, state }) => state === 'working' && id !== agent.on?.id);
    return [...working, ...queue.filter(({ state }) => state === 'waiting')];
}

const endedRequests = ({ queue }: CourseState): Request[] =>
    queue
        .filter(({ state }) => state === 'done' || state === 'failed')
        .sort((one, other) => (other.ended ?? '').localeCompare(one.ended ?? ''))
        .slice(0, SHOWN_AS_ENDED);

function StopButton({ request }: { request: Request }) {
    const cancel = useCancelRequest();
    return (
        <p>
            <ActionButton action={cancel} onPress={() => cancel.mutate(request.id)}>
                Stop
            </ActionButton>
        </p>
    );
}

function UpdateOffer() {
    const { update, queue } = useCourse();
    const request = useRequestWork();
    const isAskedFor = queue.some((request) => request.kind === 'update-tool' && isOpen(request));
    if (!update || isAskedFor) return null;
    return (
        <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            A new version of repo-lecture is out.
            <ActionButton action={request} onPress={() => request.mutate({ kind: 'update-tool' })}>
                Update
            </ActionButton>
        </p>
    );
}

function OpenRequests({ requests }: { requests: Request[] }) {
    if (requests.length === 0) return null;
    return (
        <ul>
            {requests.map((request) => (
                <OpenRequest key={request.id} request={request} />
            ))}
        </ul>
    );
}

function OpenRequest({ request }: { request: Request }) {
    const cancel = useCancelRequest();
    const about = describeRequest(request, useCourse());
    const isWaiting = request.state === 'waiting';
    const word = isWaiting ? 'Cancel' : 'Stop';
    return (
        <li className={ROW}>
            <span>
                {about}
                {request.comment && <SmallPrint>{request.comment}</SmallPrint>}
            </span>
            <Status status={isWaiting ? { mark: 'line', text: 'In line' } : { mark: 'work', text: 'In progress' }} />
            <ActionButton
                action={cancel}
                look="quiet"
                label={`${word}: ${about}`}
                onPress={() => cancel.mutate(request.id)}
            >
                {word}
            </ActionButton>
        </li>
    );
}

function EndedRequests({ requests }: { requests: Request[] }) {
    const course = useCourse();
    if (requests.length === 0) return null;
    return (
        <>
            <h3 className="mt-2 text-sm text-ink-muted">Before that</h3>
            <ul>
                {requests.map((request) => (
                    <li key={request.id} className={ROW}>
                        <span>
                            {describeRequest(request, course)}
                            {request.reason && <SmallPrint>{request.reason}</SmallPrint>}
                        </span>
                        <Status
                            status={{
                                mark: request.state === 'done' ? 'done' : 'fail',
                                text: request.ended ? ago(request.ended) : '',
                            }}
                        />
                    </li>
                ))}
            </ul>
        </>
    );
}
