import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { catalogue, catalogueOf } from '../engine/scenes/catalogue.ts';
import { GROUPS } from '../engine/scenes/meta.ts';
import { KINDS } from '../engine/scenes/schemas.ts';
import { checkLesson } from '../engine/server/lesson/check.ts';
import { buildExamplesFilm } from '../engine/server/lesson/examples.ts';
import { DOCUMENTS } from '../engine/shared/course/documents.ts';
import { copyDemo, course, lecture, served } from './helpers.ts';

const EVERY = '01-02-every-scene';

function without(kinds: string[]) {
    const demo = copyDemo();
    writeFileSync(join(demo.dir, 'course.json'), JSON.stringify({ name: 'demo', without: kinds }));
    return demo;
}

test('a kind of scene the viewer turned off is an error in a lesson that uses it', () => {
    const { env, dir } = without(['quiz']);
    const lesson = JSON.parse(readFileSync(join(dir, 'lessons', `${EVERY}.json`), 'utf8'));
    const at = lesson.segments.findIndex((segment: { scene?: { type: string } }) => segment.scene?.type === 'quiz') + 1;
    expect(checkLesson(course(env), EVERY).errors).toEqual([
        `segment ${at}: the viewer turned the scene quiz off for this course`,
    ]);
    expect(checkLesson(course(copyDemo().env), EVERY).errors).toEqual([]);
});

test('only a kind of scene there is can be turned off', () => {
    expect(DOCUMENTS.course.schema.safeParse({ name: 'demo', without: ['quiz', 'flow'] }).success).toBe(true);
    expect(DOCUMENTS.course.schema.safeParse({ name: 'demo', without: ['nothing'] }).success).toBe(false);
});

test('the catalogue the agent reads for a course leaves out what the viewer turned off', () => {
    expect(catalogue(['quiz'])).not.toContain('### `quiz`');
    expect(catalogue(['quiz'])).toContain('### `code`');
    const { env } = without(['quiz', 'compare']);
    const printed = lecture(env, 'catalogue');
    expect(printed.status).toBe(0);
    expect(printed.stdout).not.toMatch(/### `(quiz|compare)`/);
    expect(printed.stdout).toContain('### `flow`');
    expect(printed.stdout).toContain('Turned off by the viewer for this course: quiz, compare.');
    // Asked for alone, a kind that is turned off says so before anything else; one that is not says nothing of it.
    expect(catalogueOf(['quiz'], ['quiz'])).toMatch(
        /^Turned off by the viewer for this course: do not use it\.\n\n### `quiz`/,
    );
    expect(catalogueOf(['code'], ['quiz'])).toMatch(/^### `code`/);
    const one = lecture(env, 'catalogue', 'compare');
    expect(one.stdout).toMatch(/^Turned off by the viewer for this course: do not use it\.\n\n### `compare`/);
});

test('the example of every kind of scene is one film, which the page asks for with the question each kind answers', async () => {
    const film = await buildExamplesFilm();
    // An exercise with an answer is two segments, as in a lesson: asked, and answered by the segment that keeps it.
    const order = Object.entries(KINDS).flatMap(([type, { meta }]) => (meta.answer ? [type, type] : [type]));
    expect(film.segments.map((segment) => segment.scene.type)).toEqual(order);
    expect(film.segments.filter((segment) => segment.keeps)).toHaveLength(order.length - Object.keys(KINDS).length);
    const { get } = await served({ bare: true });
    const answer = JSON.parse((await get('/api/scenes')).body);
    expect(answer.film.segments).toHaveLength(order.length);
    // The page shows the groups in the order in which it meets them.
    const groups = answer.kinds.map((kind: { group: string }) => kind.group);
    expect([...new Set(groups)]).toEqual([...GROUPS]);
    expect(answer.kinds).toContainEqual({
        type: 'title',
        group: KINDS.title.meta.group,
        question: KINDS.title.meta.question,
    });
});
