import { expect, test, vi } from 'vitest';
import { KINDS } from '../engine/scenes/schemas.ts';

const fails = vi.hoisted(() => ({ next: true }));
vi.mock('../engine/server/lesson/film/build-film.ts', async (original) => {
    const real = await original<typeof import('../engine/server/lesson/film/build-film.ts')>();
    const buildFilm: typeof real.buildFilm = (...given) => {
        if (!fails.next) return real.buildFilm(...given);
        fails.next = false;
        return Promise.reject(new Error('the target could not be read'));
    };
    return { ...real, buildFilm };
});

test('a making of the film of examples that failed is not kept: the next asking makes it', async () => {
    const { buildExamplesFilm } = await import('../engine/server/lesson/examples.ts');
    await expect(buildExamplesFilm()).rejects.toThrow('the target could not be read');
    const film = await buildExamplesFilm();
    expect(film.segments.length).toBeGreaterThanOrEqual(Object.keys(KINDS).length);
    // And a film that was made is made once.
    expect(await buildExamplesFilm()).toBe(film);
});
