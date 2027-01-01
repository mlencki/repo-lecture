import { skipToken, useQuery } from '@tanstack/react-query';
import { type Film, parseFilm } from '../../shared/lesson/film.ts';
import { Damaged } from '../../shared/refused.ts';
import { answerOf, askForFilm } from './server.ts';

export const useFilm = (lesson: string, version?: number | 'draft' | 'newest') =>
    useQuery({
        queryKey: ['film', lesson, version],
        queryFn: version ? () => readFilm(lesson, version) : skipToken,
        // While another version is read, the one before stays.
        placeholderData: (before?: Film) => (before?.id === lesson ? before : undefined),
    });

async function readFilm(lesson: string, version: number | 'draft' | 'newest'): Promise<Film> {
    const file = await answerOf(askForFilm(lesson, version)).catch((error) => {
        throw error instanceof SyntaxError ? new Damaged(error.message) : error;
    });
    return parseFilm(file);
}
