import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { Legend } from '../parts/Legend.tsx';
import { moment, since } from '../parts/motion.ts';
import { emphasis, pointing, standing } from '../parts/pointing.ts';
import './screen.css';

const PAGE = { width: 1130, height: 610 };

export function Scene({ scene, segment, before, time }: SceneProps<'screen'>) {
    const { title, items, press } = scene;
    const told = items.filter((item) => item.does);
    const pointed = pointing({ scene, segment, before, time }, told.length);
    const was = continued(scene, before?.scene);
    const isTold = (id: string) => was?.items.some((item) => item.id === id && item.does);
    const drawn = (index: number) => (isTold(told[index].id) ? standing(pointed.drawn(index)) : pointed.drawn(index));
    const pressed = items.find((item) => item.id === press);
    // The press comes near the end, when both parts are known: a ring goes out from the pointer and is gone.
    const ring = since(time, moment(segment, 0.8), 0.8);
    return (
        <div className="screen-of">
            <div className="window" style={{ width: PAGE.width }}>
                <div className="top-of">
                    <i />
                    <i />
                    <i />
                    <span>{title}</span>
                    <em>{told.length > 0 ? 'a sketch, drawn from the code' : 'a sketch'}</em>
                </div>
                <div className="sketch" style={{ height: PAGE.height }}>
                    {items.map(({ id, kind, label, x, y, w, h }) => {
                        const number = told.findIndex((item) => item.id === id);
                        const isLit = number >= 0 && drawn(number).lit;
                        return (
                            <div
                                key={id}
                                className="item"
                                data-kind={kind}
                                data-lit={isLit || id === press}
                                style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
                            >
                                <span>{label}</span>
                            </div>
                        );
                    })}
                    {told.map((item, index) => (
                        <span
                            key={item.id}
                            className="badge"
                            style={{ left: `${item.x + item.w}%`, top: `${item.y}%`, opacity: emphasis(drawn(index)) }}
                        >
                            {index + 1}
                        </span>
                    ))}
                    {pressed && (
                        <div
                            className="pointer"
                            style={{ left: `${pressed.x + pressed.w / 2}%`, top: `${pressed.y + pressed.h / 2}%` }}
                        >
                            <span
                                className="ring"
                                style={{ scale: `${0.2 + ring}`, opacity: ring > 0 ? 1 - ring : 0 }}
                            />
                            <svg width="40" height="48" viewBox="0 0 20 24" aria-hidden="true">
                                <path d="M1 1V19L6 14.5 9.5 22 13 20.5 9.5 13H16Z" />
                            </svg>
                        </div>
                    )}
                </div>
            </div>
            <Legend
                items={told.map(({ does, file, line }) => ({ label: does as string, code: `${file}:${line}` }))}
                drawn={drawn}
            />
        </div>
    );
}
