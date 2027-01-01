// The lesson on the stage, in the version the viewer is on. A lesson made again while it is open does not change under
// the viewer: the page says that a newer version is ready, and they go to it, or stay, when they choose.

import { useEffect, useState } from 'react';
import type { LessonState } from '../../shared/course/state.ts';
import { useCourse } from '../data/course.ts';
import { useMarkWatched } from '../data/course-actions.ts';
import { keepPlace } from '../data/kept-in-browser.ts';
import { canWatch } from '../data/lesson-rules.ts';
import { SITE } from '../data/site.ts';
import { LessonActions } from '../plan/LessonActions.tsx';
import { ActionError } from '../ui/ActionError.tsx';
import { Hint } from '../ui/Hint.tsx';
import { Notice } from '../ui/Notice.tsx';
import { Status } from '../ui/Status.tsx';
import { lessonStatus } from '../ui/status.ts';
import { LessonHeading } from './LessonHeading.tsx';
import { NewerVersion } from './NewerVersion.tsx';
import { NoteForm } from './NoteForm.tsx';
import { Player } from './Player.tsx';
import { Poster } from './Poster.tsx';
import { getTime } from './stage-time.ts';

type Props = { lesson: LessonState; module?: string; from: number };

export function WatchLesson({ lesson, module, from }: Props) {
    const newest = lesson.versions.at(-1) ?? 0;
    const [version, setVersion] = useState(newest);
    const markWatched = useMarkWatched();
    const mark = (watched: boolean) => markWatched.mutate({ lesson: lesson.id, watched });
    const isWatched = markWatched.isPending ? markWatched.variables?.watched : Boolean(lesson.watched);
    useKeptPlace(lesson.id);
    return (
        <>
            <LessonHeading lesson={lesson} module={module}>
                {lesson.versions.length > 1 && (
                    <VersionChoice versions={lesson.versions} version={version} choose={setVersion} />
                )}
                <label className="flex min-h-control cursor-pointer items-center gap-2 rounded-full border border-rule px-3 text-sm text-ink-muted hover:text-ink has-checked:text-ink">
                    <input type="checkbox" checked={isWatched} onChange={(event) => mark(event.target.checked)} />
                    Watched
                </label>
                <ActionError error={markWatched.error} />
            </LessonHeading>
            {version < newest && canWatch(lesson) && (
                <NewerVersion lesson={lesson.id} version={version} newest={newest} goTo={setVersion} />
            )}
            <Making lesson={lesson} />
            <Player
                lesson={lesson.id}
                version={version}
                from={from}
                isNewest={version === newest}
                poster={<Poster lesson={lesson} module={module} />}
                onEnd={() => lesson.watched || mark(true)}
            />
            {!SITE && <NoteForm lesson={lesson.id} version={version} />}
        </>
    );
}

function useKeptPlace(lesson: string): void {
    const course = useCourse().id;
    useEffect(() => {
        const keep = () => keepPlace(course, lesson, getTime());
        addEventListener('pagehide', keep);
        return () => {
            removeEventListener('pagehide', keep);
            keep();
        };
    }, [course, lesson]);
}

type VersionChoiceProps = { versions: number[]; version: number; choose(version: number): void };

const VersionChoice = ({ versions, version, choose }: VersionChoiceProps) => (
    <select
        className="border-transparent bg-transparent text-sm text-ink-muted"
        aria-label="Version"
        value={version}
        onChange={(event) => choose(Number(event.target.value))}
    >
        {versions.toReversed().map((each, index) => (
            <option key={each} value={each}>
                Version {each}
                {index === 0 && ' (newest)'}
            </option>
        ))}
    </select>
);

function Making({ lesson }: { lesson: LessonState }) {
    const { watch, work, changed } = lesson;
    if (SITE || !(watch === 'changed' || watch === 'broken' || work)) return null;
    return (
        <Notice>
            <span className="flex-auto">
                <Status status={lessonStatus(lesson)} />
            </span>
            <LessonActions lesson={lesson} />
            {changed.length > 0 && (
                <details className="basis-full">
                    <summary>What changed</summary>
                    <Hint>The lesson may no longer be true about: {changed.join(', ')}.</Hint>
                </details>
            )}
        </Notice>
    );
}
