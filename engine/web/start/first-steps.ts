import type { CourseState, CurrentWork } from '../../shared/course/state.ts';
import { type Status, workStatus } from '../ui/status.ts';

export type FirstStep = {
    name: string;
    about: string;
    status: Status;
    /** The request that starts the step, when nobody is at it though it could be done. */
    startsWith?: 'refresh-map' | 'revise-programme';
};

const DONE: Status = { mark: 'done', text: 'Done' };
const PLANNED: Status = { mark: 'planned', text: '' };

const isIdle = (work?: CurrentWork) => !work || work.state === 'failed';
const statusOf = (work?: CurrentWork) => (work ? workStatus(work) : PLANNED);

export function firstSteps({ documents, revisions, making }: CourseState): FirstStep[] {
    const isRead = Boolean(documents.map);
    const hasPlan = Boolean(documents.programme);
    // Also when the viewer had nothing to say: an empty profile is one.
    const hasProfile = Boolean(revisions.profile);
    return [
        {
            name: 'Reading the project',
            about: 'Finding the main parts and how they work together.',
            status: isRead ? DONE : statusOf(making.map),
            startsWith: !isRead && isIdle(making.map) ? 'refresh-map' : undefined,
        },
        {
            name: 'A few words about you',
            about: 'So that lessons explain what is new to you, and nothing you know.',
            status: hasProfile ? DONE : { mark: 'ask', text: 'Answer now, while it reads, or skip' },
        },
        {
            name: 'Your plan',
            about: 'You choose which lessons get made.',
            status: hasPlan ? DONE : statusOf(making.plan),
            startsWith: !hasPlan && isRead && hasProfile && isIdle(making.plan) ? 'revise-programme' : undefined,
        },
    ];
}
