// ?frame in the address leaves the stage alone on the page at its true size: the picture a still or a video is made of.
// ?frame=draft shows the draft of the agent instead of what the viewer is given.
import { Stage } from '../../scenes/parts/Stage.tsx';
import { useHash } from '../app/place.ts';
import { useFilm } from '../data/films.ts';
import { useShownFilm, useTime } from './stage-time.ts';

export function StageOnly() {
    const isDraft = new URLSearchParams(location.search).get('frame') === 'draft';
    const { data: film } = useFilm(useHash(), isDraft ? 'draft' : 'newest');
    const time = useTime();
    useShownFilm(film);
    return film && <Stage film={film} time={time} />;
}
