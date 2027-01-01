import { type HierarchyRectangularNode, hierarchy, treemap } from 'd3-hierarchy';
import { useMemo } from 'react';
import type { Film } from '../../shared/lesson/film.ts';
import type { SceneProps } from '../index.ts';
import { within } from '../parts/excerpt.ts';
import { Legend } from '../parts/Legend.tsx';
import { between, dimmed, since } from '../parts/motion.ts';
import { PathHead } from '../parts/PathHead.tsx';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import { sizeWithin } from '../parts/text.ts';
import './heatmap.css';

type Group = NonNullable<Film['maps']>[string]['groups'][number];
type Node = { path: string; size?: number; changes?: number; children?: Node[] };
type Tile = HierarchyRectangularNode<Node>;

const HEAD = 48;
const BESIDE = 480;
const NAME = 34;
/** The name of a tile, and the least it is drawn at: a longer one is left out. */
const [TILE, SMALLEST] = [{ size: 23 }, 18];
const QUIET = 20;

function laid(groups: Group[], width: number, height: number): Tile[] {
    const root = hierarchy<Node>({
        path: '',
        children: groups.map(({ path, tiles }) => ({ path, children: tiles })),
    }).sum(({ size }) => size ?? 0);
    const { children = [] } = treemap<Node>()
        .size([width, height])
        .paddingInner(3)
        .paddingTop(({ depth }) => (depth === 1 ? NAME : 0))
        .round(true)(root);
    return children;
}

/** The tiles a path is about: those in it, else the one it lies in, else the one that holds the rest of its folder. */
function tilesOf(path: string, all: Tile[]): Tile[] {
    const own = all.filter(({ data }) => within(data.path, path));
    if (own.length) return own;
    const around = all.filter(({ data }) => within(path, data.path));
    if (around.length) return around;
    // The small things of a folder are one tile, "folder/…", and those at the top are "…". The nearest folder has the longest name.
    const rests = all.filter(
        ({ data }) => data.path === '…' || (data.path.endsWith('/…') && within(path, data.path.slice(0, -2))),
    );
    return rests.sort((a, b) => b.data.path.length - a.data.path.length).slice(0, 1);
}

const short = (path: string, group: string) => path.slice(group.length + 1);

export function Scene({ scene, segment, before, film, time }: SceneProps<'heatmap'>) {
    const { folder = '', marks } = scene;
    const map = film.maps?.[folder];
    const width = ROOM.width - (marks.length ? BESIDE : 0);
    // Where everything lies does not depend on the time: it is worked out once, not for every frame.
    const { groups, most, about } = useMemo(() => {
        const groups = laid(map?.groups ?? [], width, ROOM.height - HEAD);
        const all = groups.flatMap((group) => group.children ?? []);
        return {
            groups,
            most: Math.max(1, ...all.map(({ data }) => data.changes ?? 0)),
            about: marks.map(({ path }) => tilesOf(path, all)),
        };
    }, [map, marks, width]);
    const heat = (changes = 0) => (map?.commits ? 8 + 47 * Math.sqrt(changes / most) : QUIET);
    const { drawn, stood } = pointing({ scene, segment, before, time }, marks.length);
    // Tiles that stood there a moment ago do not come in again: only the place moved on.
    // A tile no mark is about steps back once a mark has come, but not for a mark that has no tile.
    const pointed = Math.max(0, ...about.map((tiles, index) => (tiles.length ? drawn(index).come.opacity : 0)));
    return (
        <div className="heatmap">
            <PathHead
                path={folder || film.target}
                remark={`${map?.files ?? 0} files of code${map?.commits ? `, coloured by the newest ${map.commits} commits` : ''}`}
            />
            <div className="tiles" style={{ top: HEAD, width, height: ROOM.height - HEAD }}>
                {groups.map((group) => (
                    <div
                        key={group.data.path}
                        className="district"
                        style={{ left: group.x0, top: group.y0, width: group.x1 - group.x0 }}
                    >
                        {group.x1 - group.x0 > 60 && group.data.path}
                    </div>
                ))}
                {groups.flatMap((group, place) => {
                    const begins = segment.start + (place / groups.length) * 0.6;
                    const come = stood ? 1 : since(time, begins);
                    return (group.children ?? []).map((tile) => {
                        const { path, changes } = tile.data;
                        const [wide, high] = [tile.x1 - tile.x0, tile.y1 - tile.y0];
                        const name = path === group.data.path ? '' : short(path, group.data.path);
                        const nameSize = sizeWithin(wide - 14, name, TILE);
                        const own = about.flatMap((tiles, index) => (tiles.includes(tile) ? [drawn(index)] : []));
                        const strength = Math.max(0, ...own.map((mark) => mark.strength * mark.come.opacity));
                        const framed = Math.max(0, ...own.map((mark) => mark.come.opacity));
                        return (
                            <div
                                key={path}
                                className="tile"
                                title={path}
                                style={{
                                    left: tile.x0,
                                    top: tile.y0,
                                    width: wide,
                                    height: high,
                                    fontSize: nameSize,
                                    background: `color-mix(in srgb, var(--accent) ${Math.round(heat(changes))}%, var(--panel))`,
                                    opacity: come * between(1, dimmed(0.45, strength), pointed),
                                }}
                            >
                                {framed > 0 && <i style={{ opacity: framed }} />}
                                {high > 28 && nameSize >= SMALLEST && name}
                            </div>
                        );
                    });
                })}
                {about.map((tiles, index) => {
                    const largest = [...tiles].sort((a, b) => (b.value ?? 0) - (a.value ?? 0))[0];
                    if (!largest) return null;
                    const [left, top] = [(largest.x0 + largest.x1) / 2, (largest.y0 + largest.y1) / 2];
                    return (
                        <span key={index} className="badge" style={{ left, top, opacity: emphasis(drawn(index)) }}>
                            {index + 1}
                        </span>
                    );
                })}
            </div>
            {marks.length > 0 && (
                <Legend items={marks.map(({ label, path }) => ({ label, code: path }))} drawn={drawn} />
            )}
        </div>
    );
}
