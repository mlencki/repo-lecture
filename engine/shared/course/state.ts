import type { Trouble } from '../refused.ts';
import type { DocumentName, Documents, PlannedLesson } from './documents.ts';
import type { CodeMap } from './modules.ts';
import type { Note } from './notes.ts';
import type { QueuedRequest } from './requests.ts';

export type CurrentWork = QueuedRequest & { before?: number };

export type LessonState = {
    id: string;
    title: string;
    module: string;
    skipped: boolean;
    planned?: PlannedLesson;
    /**
     * 'changed': its code changed since. 'newer': a newer version of the tool made it. 'broken': its file is
     * damaged.
     */
    watch: 'nothing' | 'ready' | 'changed' | 'newer' | 'broken';
    /** Or why it failed, when nothing was made since. */
    work?: CurrentWork;
    /** As "file first-last". */
    changed: string[];
    versions: number[];
    /** Milliseconds since 1970. */
    made?: number;
    minutes?: number;
    silent: boolean;
    watched?: string;
};

export type AgentState = {
    /** 'quiet': works and gave no sign for long. 'ready': waits for a request. */
    is: 'asks' | 'works' | 'quiet' | 'ready' | 'away';
    on?: QueuedRequest;
    waiting: number;
};

export const COURSE_STEPS = ['profile', 'code', 'plan'] as const;
export type CourseStep = (typeof COURSE_STEPS)[number];

export type ListedCourse = { id: string; name: string } & (
    | { state: CourseState }
    | { state?: undefined; error: string; trouble?: Trouble }
);

export type CourseState = {
    id: string;
    name: string;
    target: string;
    documents: Documents;
    revisions: Record<DocumentName, string>;
    step?: CourseStep;
    making: { map?: CurrentWork; plan?: CurrentWork };
    moduleMaps: Record<string, CodeMap>;
    sizes: Record<string, number>;
    lessons: LessonState[];
    agent: AgentState;
    queue: QueuedRequest[];
    notes: (Note & { work?: CurrentWork })[];
    plans: number[];
    problems: string[];
    /** These are no fault in the files of the course. */
    troubles: Trouble[];
    update: boolean;
};
