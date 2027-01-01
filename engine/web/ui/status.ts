// The words and marks of every status on the page. The server says what is so; here, and nowhere else, it is put in the
// words of the viewer.

import type { AgentState, CourseState, CurrentWork, LessonState } from '../../shared/course/state.ts';
import { ago, many } from '../../shared/format.ts';
import type { Refused, Trouble } from '../../shared/refused.ts';

export function describeTrouble(trouble: Trouble, { hasLessons }: { hasLessons: boolean }): string {
    switch (trouble) {
        case 'newer':
            return 'A part of this course was made with a newer version of repo-lecture. Update repo-lecture to see it.';
        case 'moved':
            return [
                'The folder of this project is not where it was.',
                hasLessons && 'Lessons that are made still play.',
                'To go on with the course, put the folder back and start your agent in it as you did the first time, or tell your agent where the folder is now.',
            ]
                .filter(Boolean)
                .join(' ');
    }
}

export const describeRefusal = ({ trouble, message }: Refused): string =>
    trouble ? describeTrouble(trouble, { hasLessons: false }) : message;

export type Mark = 'free' | 'planned' | 'line' | 'work' | 'ready' | 'changed' | 'ask' | 'fail' | 'done' | 'away';
export type Status = {
    mark: Mark;
    text: string;
    /** A line under it, when there is more to say. */
    note?: string;
};

/** Makes a sentence fit into another one. A short form at its start, such as API, stays as it is. */
export const inSentence = (text: string) => (/^[A-Z][a-z]/.test(text) ? text[0].toLowerCase() + text.slice(1) : text);

export function workStatus(work: CurrentWork): Status {
    switch (work.state) {
        case 'asking':
            return { mark: 'ask', text: 'Needs your answer' };
        case 'working':
            return {
                mark: 'work',
                text: work.doing ? `In progress: ${inSentence(work.doing)}` : 'In progress',
                note: work.started && `Started ${ago(work.started)}`,
            };
        case 'waiting':
            return { mark: 'line', text: work.before ? `In line, ${work.before} before it` : 'Next in line' };
        case 'failed':
            return { mark: 'fail', text: 'Could not be made', note: work.reason };
        case 'done':
            return { mark: 'done', text: 'Done' };
    }
}

function watchStatus(watch: Exclude<LessonState['watch'], 'nothing'>, watched?: string): Status {
    switch (watch) {
        case 'ready':
            return { mark: 'ready', text: watched ? 'Watched' : 'Ready' };
        case 'changed':
            return { mark: 'changed', text: 'Code has changed' };
        case 'newer':
            return { mark: 'away', text: 'Update repo-lecture to watch', note: 'Made with a newer version.' };
        case 'broken':
            return { mark: 'fail', text: 'Damaged' };
    }
}

/**
 * How far a lesson is. What can be watched is said first, and that it is being made again under it, unless that
 * needs the viewer.
 */
export function lessonStatus({ watch, watched, work }: LessonState): Status {
    if (watch === 'nothing') return work ? workStatus(work) : { mark: 'planned', text: 'Planned' };
    const watchable = watchStatus(watch, watched);
    if (!work) return watchable;
    const { mark, text, note } = workStatus(work);
    switch (work.state) {
        case 'working':
            return { ...watchable, note: 'A new version is being made' };
        case 'waiting':
            return { ...watchable, note: 'A new version is in line' };
        case 'asking':
        case 'failed':
            return { mark, text, note };
        case 'done':
            return { ...watchable, note: text };
    }
}

export function describeRequest(request: CurrentWork, course: CourseState): string {
    const lesson = course.lessons.find(({ id }) => id === request.lesson)?.title ?? request.lesson;
    const module = course.documents.map?.modules.find(({ id }) => id === request.module)?.name;
    switch (request.kind) {
        case 'write-lesson':
            return `“${lesson}”`;
        case 'revise-programme':
            return course.documents.programme ? 'A change of the plan' : 'Your plan';
        case 'answer-note':
            return lesson ? `Your question about “${lesson}”` : 'Your question';
        case 'profile-changed':
            return 'The course, for what you said about you';
        case 'refresh-map':
            return module ? `A closer look at “${module}”` : 'Reading your project';
        case 'update-tool':
            return 'The new version of repo-lecture';
        default:
            return 'Several lessons';
    }
}

const FEWEST_TO_JUDGE_BY = 3;

/** How many minutes the agent takes for a lesson, on average; nothing while too few were made to judge by. */
function minutesForALesson(course: CourseState): number | undefined {
    const minutes = course.queue.flatMap(({ kind, state, started, ended }) =>
        kind === 'write-lesson' && state === 'done' && started && ended
            ? [(Date.parse(ended) - Date.parse(started)) / 60_000]
            : [],
    );
    if (minutes.length < FEWEST_TO_JUDGE_BY) return undefined;
    return minutes.reduce((sum, each) => sum + each, 0) / minutes.length;
}

function describeLine(course: CourseState): string {
    const { waiting } = course.agent;
    if (!waiting) return '';
    const lessons = course.queue.filter(({ kind, state }) => kind === 'write-lesson' && state === 'waiting').length;
    const minutes = Math.round((minutesForALesson(course) ?? 0) * lessons);
    const forecast = minutesForALesson(course) && lessons ? `, about ${many(Math.max(1, minutes), 'minute')}` : '';
    return `${waiting} more in line${forecast}.`;
}

export function agentStatus(course: CourseState): Status {
    const { is, on, waiting }: AgentState = course.agent;
    switch (is) {
        case 'asks':
            return { mark: 'ask', text: 'Needs your answer', note: on?.question };
        case 'works':
            return {
                mark: 'work',
                text: on ? describeCurrentWork(on, course) : 'In progress',
                note: [on?.doing && `${on.doing}.`, describeLine(course)].filter(Boolean).join(' '),
            };
        case 'quiet':
            return {
                mark: 'line',
                text: `Quiet for ${many(on?.quiet ?? 0, 'minute')}`,
                note: 'It may be thinking, or its window may be waiting for a yes from you. If it was closed, connect an agent again: the work goes on.',
            };
        case 'ready':
            return { mark: 'free', text: 'Ready', note: 'Pick a lesson or ask a question. It starts right away.' };
        case 'away':
            return waiting
                ? {
                      mark: 'away',
                      text: `Not connected, ${waiting} in line`,
                      note: 'Nothing is lost. The work goes on once an agent is back: open yours in the project and paste this line.',
                  }
                : {
                      mark: 'away',
                      text: 'Not connected',
                      note: 'Your lessons still play. To make more, open your agent in the project and paste this line.',
                  };
    }
}

const describeCurrentWork = (work: CurrentWork, course: CourseState) =>
    work.kind === 'write-lesson' ? `Making ${describeRequest(work, course)}` : describeRequest(work, course);
