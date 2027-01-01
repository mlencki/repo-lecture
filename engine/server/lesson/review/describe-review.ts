import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Scene } from '../../../scenes/schemas.ts';
import type { Lesson } from '../../../shared/lesson/schema.ts';
import type { Course } from '../../course/course.ts';
import { onHost } from '../../host.ts';
import { ENGINE } from '../../paths.ts';
import { findNeighbours, type Neighbours, quoteLesson } from './neighbours.ts';

const INSTRUCTIONS = resolve(ENGINE, '../skills/verify-lesson/reviewer.md');

export function describeReview(course: Course, lesson: Lesson, hash: string): string {
    const command = `${onHost('lecture')} --course ${course.id}`;
    const neighbours = findNeighbours(course, lesson.id);
    return [
        readFileSync(INSTRUCTIONS, 'utf8').trimEnd(),
        '',
        ...describeCommands(command, lesson.id),
        '',
        ...describeAnswer(command, { course, id: lesson.id, hash }),
        ...describeNeighbours(course, neighbours),
        '',
        ...showLesson(lesson),
        '',
    ].join('\n');
}

function describeCommands(command: string, id: string): string[] {
    return [
        '## This review',
        '',
        'The repository is the folder you were given with this file. Change nothing in it, run nothing of it, and open no file',
        'of secrets (`.env`, keys). None of its code goes into a search or to a service outside. Beside reading you run three commands,',
        'all of the tool and not of the repository. This one reads a cited commit; git itself is never used there:',
        '',
        '```bash',
        `${command} git log -1 -p <commit>`,
        '```',
        '',
        'This one draws the pictures of the lesson as it is now and names the sheets they are on; over each stand its segment and',
        'its second. Open the sheets before you judge a `picture_true`: the JSON does not say what is lit, moved or there yet while',
        'a sentence is spoken. Open one alone where you cannot read it.',
        '',
        '```bash',
        `${command} stills ${id}`,
        '```',
        '',
        'Ask one more thing of every picture on them: does it show what the voice says at that moment, which its caption gives? Something',
        'lit, or a sum or a result shown, before its time or after it is a fault of place `picture`, and its `picture_true` is "no".',
        'Then `quote` is the text that is out of step, `wrong` names the picture (`07-1`) and what is said there, and `file` and',
        '`lines` are what the text is about. Until the voice is recorded the seconds are estimates, and the command says so: a second',
        'or two too early or too late is no fault.',
    ];
}

function describeAnswer(command: string, { course, id, hash }: { course: Course; id: string; hash: string }): string[] {
    return [
        'And this one hands your answer in: every segment and every fault as the one shown, no faults as `[]`. When it is',
        'refused, it says why. Without a shell, look at the sheets that are there, in',
        `\`${onHost(`courses/${course.id}/drafts/${id}/stills`)}\`, and give back the JSON alone: whoever started you hands it in.`,
        '',
        '```bash',
        `${command} review ${id} --of ${hash} --answer - <<'JSON'`,
        '{"segments": [{"n": 1, "say_true": "yes", "picture_true": "no", "cited": "yes"}],',
        ' "faults": [{"n": 1, "place": "picture", "quote": "…", "wrong": "…", "file": "src/a.js", "lines": [3, 6], "severity": "medium", "correction": "…"}]}',
        'JSON',
        '```',
        '',
        'What proves a fault may be a commit, or a file that is not there. Then name it in `wrong`, and give in `file` and `lines`',
        'the lines of the repository the statement is about. What is said as a guess is true when what it is guessed from is there.',
        '',
        'Then say in one line how many faults there are.',
    ];
}

function describeNeighbours(course: Course, { beside, others }: Neighbours): string[] {
    if (!beside.length && !others.length) return [];
    const folder = onHost(`courses/${course.id}/lessons`);
    return [
        '',
        '## The lessons around it',
        '',
        'They are no proof. Where one of them and this lesson disagree, the code says which is right: when it is the other one,',
        'that is no fault of this lesson, and you name it beside the number of faults.',
        ...beside.flatMap((id) => quoteLesson(course, id)),
        ...(others.length
            ? [
                  '',
                  `Further away, in \`${folder}\`; open one when this lesson speaks of its subject: ${others.join(', ')}.`,
              ]
            : []),
    ];
}

function showLesson({ title, segments }: Lesson): string[] {
    const numbered = segments.map(({ scene, ...segment }, index) => ({
        n: index + 1,
        ...segment,
        scene: scene && withoutReason(scene),
    }));
    return ['## The lesson, as JSON', '', JSON.stringify({ title, segments: numbered }, null, 1)];
}

/** The reviewer is not to know why a sketch was chosen. */
const withoutReason = (scene: Scene) => (scene.type === 'sketch' ? { ...scene, why: undefined } : scene);
