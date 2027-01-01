import { type ReactNode, useEffect, useState } from 'react';
import { Damaged, MadeByNewerTool } from '../../shared/refused.ts';
import { useFilm } from '../data/films.ts';
import { Button } from '../ui/Button.tsx';
import { Hint } from '../ui/Hint.tsx';
import { FilmPlayer } from './FilmPlayer.tsx';
import { setTime, useShownFilm } from './stage-time.ts';

type Props = {
    lesson: string;
    version: number;
    from: number;
    poster: ReactNode;
    /** Of a damaged lesson the newest version is made again; from an older one the viewer goes to the newest. */
    isNewest: boolean;
    onEnd(): void;
};

export function Player({ lesson, version, from, poster, isNewest, onEnd }: Props) {
    const { data: film, error, refetch } = useFilm(lesson, version);
    useShownFilm(film);
    // Where the lesson is opened, and not each change of the address after that.
    const [start] = useState(from);
    useEffect(() => setTime(start), [start]);
    if (error) return <NoFilm error={error} isNewest={isNewest} retry={refetch} />;
    // An answer belongs to the version it was given in: another one may ask something else at that segment.
    return film && <FilmPlayer key={film.version} film={film} poster={poster} onEnd={onEnd} />;
}

function NoFilm({ error, isNewest, retry }: { error: Error; isNewest: boolean; retry(): void }) {
    return (
        <Hint role="alert">
            {error instanceof MadeByNewerTool &&
                'This lesson was made with a newer version of repo-lecture. Update repo-lecture to watch it.'}
            {error instanceof Damaged &&
                (isNewest
                    ? 'This lesson is damaged. Make it again to watch it.'
                    : 'This version is damaged. Watch the newest one instead.')}
            {!(error instanceof MadeByNewerTool || error instanceof Damaged) && (
                <>
                    This lesson could not be opened. <Button onClick={() => retry()}>Try again</Button>
                </>
            )}
        </Hint>
    );
}
