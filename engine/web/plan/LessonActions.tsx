// What the viewer can do about a lesson now: the same in the plan and on the screen of the lesson.

import type { CurrentWork, LessonState } from '../../shared/course/state.ts';
import { goToAgentQuestion } from '../agent/AgentQuestion.tsx';
import { useCancelRequest, useRequestWork } from '../data/course-actions.ts';
import { SITE } from '../data/site.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { Button } from '../ui/Button.tsx';

export function LessonActions({ lesson }: { lesson: LessonState }) {
    const { title, work } = lesson;
    if (SITE) return null;
    if (work?.state === 'asking')
        return (
            <Button look="main" aria-label={`Answer about ${title}`} onClick={goToAgentQuestion}>
                Answer
            </Button>
        );
    if (work && work.state !== 'failed') return <CancelLesson title={title} work={work} />;
    return <MakeLesson lesson={lesson} />;
}

function CancelLesson({ title, work }: { title: string; work: CurrentWork }) {
    const cancel = useCancelRequest();
    const word = work.state === 'waiting' ? 'Cancel' : 'Stop';
    return (
        <ActionButton action={cancel} look="quiet" label={`${word}: ${title}`} onPress={() => cancel.mutate(work.id)}>
            {word}
        </ActionButton>
    );
}

function MakeLesson({ lesson }: { lesson: LessonState }) {
    const request = useRequestWork();
    const word = makingWord(lesson);
    if (!word) return null;
    return (
        <ActionButton
            action={request}
            look={lesson.watch === 'nothing' ? undefined : 'quiet'}
            label={`${word}: ${lesson.title}`}
            onPress={() => request.mutate({ kind: 'write-lesson', lesson: lesson.id })}
        >
            {word}
        </ActionButton>
    );
}

/** What having the lesson made means now; nothing when there is no reason to. */
function makingWord({ watch, work, silent }: LessonState): string | undefined {
    if (work) return 'Try again';
    switch (watch) {
        case 'nothing':
            return 'Make';
        case 'changed':
            return 'Update';
        case 'broken':
            return 'Make again';
        case 'ready':
            return silent ? 'Add the voice' : undefined;
        case 'newer':
            return undefined;
    }
}
