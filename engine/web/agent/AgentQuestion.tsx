import { useState } from 'react';
import type { CurrentWork } from '../../shared/course/state.ts';
import { useCourse } from '../data/course.ts';
import { useAnswerAgent } from '../data/course-actions.ts';
import { useHoldReload } from '../data/reload.ts';
import { ActionError } from '../ui/ActionError.tsx';
import { Button } from '../ui/Button.tsx';
import { clearIfStill } from '../ui/clear-if-still.ts';
import { Status } from '../ui/Status.tsx';
import { describeRequest } from '../ui/status.ts';

const FIELD = 'answer';

export const goToAgentQuestion = () => document.getElementById(FIELD)?.focus();

export function AgentQuestion() {
    const { is, on } = useCourse().agent;
    if (is !== 'asks' || !on) return null;
    // What was typed for one question is not left for the next, also when that is about the same work.
    return <AnswerForm key={`${on.id} ${on.question}`} request={on} />;
}

function AnswerForm({ request }: { request: CurrentWork }) {
    const [text, setText] = useState('');
    const answer = useAnswerAgent();
    const about = describeRequest(request, useCourse());
    useHoldReload(text !== '');
    return (
        <form
            className="mx-auto flex w-full max-w-text flex-wrap items-center gap-3 rounded-lg border border-warm bg-panel p-4 sm:px-6"
            onSubmit={(event) => {
                event.preventDefault();
                answer.mutate({ request: request.id, text }, { onSuccess: () => setText(clearIfStill(text)) });
            }}
        >
            <div className="basis-full">
                <Status status={{ mark: 'ask', text: 'Your agent asks', note: about }} />
            </div>
            <label htmlFor={FIELD} className="basis-full text-lg font-semibold whitespace-pre-wrap">
                {request.question}
            </label>
            <input
                id={FIELD}
                className="min-w-0 flex-[1_1_16rem]"
                value={text}
                onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" look="main" disabled={answer.isPending || !text.trim()}>
                Answer
            </Button>
            <ActionError error={answer.error} />
        </form>
    );
}
