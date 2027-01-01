import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { arrive, between, moment, progress, since } from '../parts/motion.ts';
import { arrangement } from './schema.ts';
import './hierarchy.css';

export function Scene({ scene, segment, before, time }: SceneProps<'hierarchy'>) {
    const { title, nodes, lit, note } = scene;
    const was = continued(scene, before?.scene);
    const [from, to] = [was && arrangement(was.nodes), arrangement(nodes)];
    const move = since(time, segment.start, 0.9);
    // What is new comes when the rest has made room for it.
    const late = progress(time, segment.start + 0.6, segment.start + 1.1);
    // A label that changes: the old one is gone before the new one comes.
    const renaming = progress(time, segment.start + 0.1, segment.start + 0.8);
    const scale = between(from?.scale ?? to.scale, to.scale, move);
    const box = {
        width: between(from?.box.width ?? to.box.width, to.box.width, move),
        height: between(from?.box.height ?? to.box.height, to.box.height, move),
    };
    const place = (id: string) => {
        const [old, now] = [from?.places[id], to.places[id]];
        return { x: between((old ?? now).x, now.x, move), y: between((old ?? now).y, now.y, move) };
    };
    const old = (id: string) => was?.nodes.find((node) => node.id === id);
    const there = (id: string) => {
        if (was) return old(id) ? 1 : late;
        const come = segment.start + to.places[id].level * 0.3;
        return since(time, come);
    };
    const light = (id: string) => {
        const [now, then] = [lit.indexOf(id), Number(was?.lit.includes(id) ?? false)];
        if (now < 0) return then * (1 - arrive(segment, time));
        const at = moment(segment, 0.1 + (0.75 * now) / lit.length);
        return Math.max(then, since(time, at));
    };
    const joined = nodes.flatMap((node) => (node.under === undefined ? [] : [{ ...node, under: node.under }]));
    return (
        <div className="hierarchy">
            <div className="eyebrow" style={{ top: between(from?.top ?? to.top, to.top, move) }}>
                {title}
            </div>
            <svg aria-hidden="true">
                {joined.map(({ id, under }) => {
                    const [a, b] = [place(under), place(id)];
                    const [ay, middle] = [a.y + box.height, (a.y + box.height + b.y) / 2];
                    const d = `M${a.x} ${ay}C${a.x} ${middle} ${b.x} ${middle} ${b.x} ${b.y}`;
                    const kept = old(id)?.under === under ? 1 : late;
                    const shown = was ? kept : there(id);
                    return (
                        <g key={id} style={{ opacity: shown }}>
                            <path d={d} />
                            <path className="lit" d={d} style={{ opacity: Math.min(light(id), light(under)) }} />
                        </g>
                    );
                })}
            </svg>
            {was?.nodes
                .filter(({ id }) => !nodes.some((node) => node.id === id))
                .map(({ id, label }) => (
                    <div
                        key={`gone ${id}`}
                        className="node"
                        aria-hidden="true"
                        style={{
                            ...from?.box,
                            left: (from?.places[id].x ?? 0) - (from?.box.width ?? 0) / 2,
                            top: from?.places[id].y,
                            fontSize: 26 * (from?.scale ?? 1),
                            opacity: 1 - arrive(segment, time),
                        }}
                    >
                        <b>{label}</b>
                    </div>
                ))}
            {nodes.map((node) => {
                const { x, y } = place(node.id);
                const changed = was !== undefined && old(node.id) !== undefined && old(node.id)?.label !== node.label;
                return (
                    <div
                        key={node.id}
                        className="node"
                        style={{
                            ...box,
                            left: x - box.width / 2,
                            top: y,
                            fontSize: 26 * scale,
                            opacity: there(node.id),
                        }}
                    >
                        <i style={{ opacity: light(node.id) }} />
                        {changed && (
                            <b className="was" aria-hidden="true" style={{ opacity: Math.max(0, 1 - 2 * renaming) }}>
                                {old(node.id)?.label}
                            </b>
                        )}
                        <b style={{ opacity: changed ? Math.max(0, 2 * renaming - 1) : 1 }}>{node.label}</b>
                        {node.note && <small>{node.note}</small>}
                    </div>
                );
            })}
            {joined.map(({ id, under, by }) => {
                if (!by) return null;
                const [a, b] = [place(under), place(id)];
                return (
                    <span
                        key={id}
                        className="by"
                        style={{ left: (a.x + b.x) / 2, top: (a.y + box.height + b.y) / 2, opacity: there(id) }}
                    >
                        {by}
                    </span>
                );
            })}
            {note && (
                <p style={{ top: to.foot, opacity: was?.note === note ? 1 : since(time, moment(segment, 0.85)) }}>
                    {note}
                </p>
            )}
        </div>
    );
}
