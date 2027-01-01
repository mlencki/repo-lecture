import { Fragment } from 'react';
import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { between, moment, rise, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import './domino.css';

const HIGH = 330;
const GAP = 44;
/** Room at the sides for a card that leans over. */
const SIDE = 40;

export function Scene({ scene, segment, before, time }: SceneProps<'domino'>) {
    const { links, gone } = scene;
    const stood = continued(scene, before?.scene);
    const width = Math.min(400, (ROOM.width - 2 * SIDE - GAP * (links.length - 1)) / links.length);
    const left = (ROOM.width - links.length * width - GAP * (links.length - 1)) / 2;
    // Only what was not down before falls now.
    const wasDown = (index: number) => stood?.gone !== undefined && index >= stood.gone - 1;
    const isDown = (index: number) => gone !== undefined && index >= gone - 1;
    const after = (index: number) => {
        const from = moment(segment, 0.1 + (0.75 * (index - (gone ?? 1) + 1)) / links.length);
        return since(time, from, 0.5);
    };
    return (
        <div className="domino" style={{ top: (ROOM.height - HIGH) / 2, height: HIGH + 12 }}>
            {links.map(({ label, falls }, index) => {
                const down = between(
                    Number(wasDown(index)),
                    Number(isDown(index)),
                    wasDown(index) === isDown(index) ? 1 : after(index),
                );
                const away = gone === index + 1;
                const come: { opacity?: number; transform?: string } =
                    stood || gone !== undefined ? {} : rise(time, moment(segment, index / links.length));
                const x = left + index * (width + GAP);
                const fall = away
                    ? { opacity: 1 - 0.55 * down, translate: `0 ${-26 * down}px` }
                    : { rotate: `${7 * down}deg` };
                return (
                    <Fragment key={index}>
                        {index > 0 && (
                            <span className="so" style={{ left: x - GAP, opacity: (1 - down) * (come.opacity ?? 1) }}>
                                →
                            </span>
                        )}
                        <div
                            className="card"
                            data-away={away && down > 0}
                            data-down={!away && down > 0.5}
                            style={{ left: x, width, height: HIGH, ...come, ...(gone === undefined ? {} : fall) }}
                        >
                            <b style={{ opacity: away ? 1 : 1 - down }}>{label}</b>
                            {!away && falls && <b style={{ opacity: down }}>{falls}</b>}
                        </div>
                        {away && (
                            <span className="taken" style={{ left: x, width, opacity: down }}>
                                taken away
                            </span>
                        )}
                    </Fragment>
                );
            })}
            <div className="floor" style={{ top: HIGH + 8 }} />
        </div>
    );
}
