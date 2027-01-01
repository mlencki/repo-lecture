import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { between, moment, progress, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import './space.css';

const HEAD = 56;

export function Scene({ scene, segment, before, time }: SceneProps<'space'>) {
    const { title, width, height, things, gaps } = scene;
    const was = continued(scene, before?.scene);
    const scale = Math.min(ROOM.width / width, (ROOM.height - HEAD) / height);
    const [wide, high] = [width * scale, height * scale];
    const move = progress(time, segment.voice, moment(segment, 0.5));
    const dots = { x: (value: number) => value * scale, y: (value: number) => value * scale };
    // Distances come when everything stands where it goes.
    const told = (index: number) => since(time, moment(segment, 0.5 + index * 0.15));
    return (
        <div className="space-of" style={{ left: (ROOM.width - wide) / 2, width: wide }}>
            <div className="eyebrow">{title}</div>
            <div className="ground" style={{ top: HEAD, width: wide, height: high }}>
                {things.map((thing) => {
                    const from = was?.things.find((each) => each.id === thing.id);
                    const [x, y] = [
                        between(from?.x ?? thing.x, thing.x, move),
                        between(from?.y ?? thing.y, thing.y, move),
                    ];
                    const [w, h] = [
                        between(from?.w ?? thing.w ?? 0, thing.w ?? 0, move),
                        between(from?.h ?? thing.h ?? 0, thing.h ?? 0, move),
                    ];
                    const size =
                        thing.w === undefined ? { width: 20, height: 20 } : { width: w * scale, height: h * scale };
                    const top = dots.y(y) - size.height / 2;
                    return (
                        <div key={thing.id} style={{ opacity: from || !was ? 1 : move }}>
                            <div
                                className="thing"
                                data-area={thing.area}
                                data-dot={thing.w === undefined}
                                style={{ left: dots.x(x) - size.width / 2, top, ...size }}
                            />
                            {/* Over the thing; inside its top edge when there is no room over it, or when it is a zone. */}
                            <span
                                className="name"
                                data-area={thing.area}
                                style={{
                                    left: Math.min(wide - 130, Math.max(130, dots.x(x))),
                                    top: thing.area || top < 40 ? Math.max(4, top + 6) : top - 38,
                                }}
                            >
                                {thing.label}
                            </span>
                        </div>
                    );
                })}
                <svg width={wide} height={high} aria-hidden="true">
                    {gaps.map(({ from, to }, index) => {
                        const [ax, ay, bx, by] = [dots.x(from[0]), dots.y(from[1]), dots.x(to[0]), dots.y(to[1])];
                        const long = Math.hypot(bx - ax, by - ay) || 1;
                        const [nx, ny] = [(-(by - ay) / long) * 11, ((bx - ax) / long) * 11];
                        return (
                            <path
                                key={index}
                                style={{ opacity: told(index) }}
                                d={`M${ax} ${ay}L${bx} ${by}M${ax + nx} ${ay + ny}L${ax - nx} ${ay - ny}M${bx + nx} ${by + ny}L${bx - nx} ${by - ny}`}
                            />
                        );
                    })}
                </svg>
                {gaps.map(({ from, to, label }, index) => (
                    <span
                        key={index}
                        className="gap"
                        // Beside a line that goes down, under one that goes across: the names stand over the things.
                        data-down={Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0])}
                        style={{
                            left: dots.x((from[0] + to[0]) / 2),
                            top: dots.y((from[1] + to[1]) / 2),
                            opacity: told(index),
                        }}
                    >
                        {label}
                    </span>
                ))}
            </div>
        </div>
    );
}
