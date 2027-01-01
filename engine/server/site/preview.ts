import type { CourseState } from '../../shared/course/state.ts';
import type { Film } from '../../shared/lesson/film.ts';
import type { Course } from '../course/course.ts';
import { readCourseState } from '../course/state/course-state.ts';
import { collectTexts } from '../target/secrets.ts';
import { listTargetFiles } from '../target/tracked-files.ts';
import { readPublishedFilm } from './films.ts';
import { selectPublicFilm } from './public-film.ts';
import { selectPublicMap } from './public-map.ts';
import { selectPublicState } from './public-state.ts';

export type SitePreview = {
    lessons: string[];
    staleLessons: string[];
    codeFiles: string[];
    pictureFiles: string[];
    pathsInMap: string[];
    /** Named anywhere in what is published, beside the files and paths above. */
    otherPaths: string[];
    mapSummary?: string;
    omittedModules: string[];
};

export const previewSite = (course: Course): SitePreview => describeSite(course, readCourseState(course));

/** `state` is that of the whole course, private things too. */
export function describeSite(course: Course, state: CourseState): SitePreview {
    const publicState = selectPublicState(state);
    const films = publicState.lessons.map(({ id }) => readPublishedFilm(course, id));
    const codeFiles = listUnique(films.flatMap(({ code }) => Object.keys(code)));
    const pictureFiles = listUnique(films.flatMap(({ pictures = {} }) => Object.keys(pictures)));
    const pathsInMap = listMappedPaths(publicState);
    const listed = new Set([...codeFiles, ...pictureFiles, ...pathsInMap]);
    return {
        lessons: films.map(({ id }) => id),
        staleLessons: state.lessons.filter(({ skipped, watch }) => !skipped && watch === 'changed').map(({ id }) => id),
        codeFiles,
        pictureFiles,
        pathsInMap,
        otherPaths: listNamedPaths(course.target, films, publicState).filter((path) => !listed.has(path)),
        mapSummary: publicState.documents.map?.summary,
        omittedModules: selectPublicMap(state).omittedModules,
    };
}

function listMappedPaths({ documents: { map }, moduleMaps }: CourseState): string[] {
    const maps = [...(map ? [map] : []), ...Object.values(moduleMaps)];
    return listUnique(
        maps.flatMap(({ modules, entries, flows, risks }) => {
            const statements = [...entries, ...flows.flatMap(({ steps }) => steps), ...risks];
            return [...modules.flatMap(({ paths }) => paths), ...statements.map(({ source }) => source.file)];
        }),
    );
}

/** Too much rather than too little: a path counts wherever its letters stand, in a longer path or an address too. */
function listNamedPaths(target: string, films: Film[], publicState: CourseState): string[] {
    const files = [...listTargetFiles(target), ...films.flatMap(listFilmPaths)];
    const folders = files.flatMap((file) => {
        const names = file.split('/');
        return names.slice(2).map((_, index) => names.slice(0, index + 2).join('/'));
    });
    // The code itself is told by its files.
    const shown = films.map((film) => ({ ...selectPublicFilm(film), code: {}, pictures: {} }));
    const texts = [...new Set(collectTexts([shown, publicState]))].join('\n');
    return listUnique([...files, ...folders]).filter((path) => texts.includes(path));
}

/** The target may have them no more. */
const listFilmPaths = ({ cited, shapes = {}, histories = {}, maps = {} }: Film): string[] => [
    ...cited.map(({ file }) => file),
    ...Object.keys(shapes),
    ...Object.keys(histories),
    ...Object.values(maps).flatMap(({ groups }) => groups.flatMap(({ tiles }) => tiles.map(({ path }) => path))),
];

const listUnique = (paths: string[]): string[] => [...new Set(paths)].sort();
