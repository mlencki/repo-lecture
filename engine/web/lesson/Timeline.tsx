import './timeline.css';
import { type PointerEvent, useState } from 'react';
import { Stage } from '../../scenes/parts/Stage.tsx';
import { type Film, segmentIndexAt, stillTime } from '../../shared/lesson/film.ts';
import { clockTime } from '../ui/times.ts';
import { asksIn } from './exercises.ts';
import { Frame } from './Frame.tsx';

type Props = { film: Film; time: number; moveTo(time: number): void };

const share = (part: number, whole: number) => Math.min(1, Math.max(0, part / whole));

export function Timeline({ film, time, moveTo }: Props) {
    const [pointedAt, setPointedAt] = useState<number>();
    const point = ({ currentTarget, clientX }: PointerEvent) => {
        const { left, width } = currentTarget.getBoundingClientRect();
        setPointedAt(share(clientX - left, width) * film.total);
    };
    return (
        <div
            className="relative h-6 min-w-0 flex-1 max-sm:-order-1 max-sm:basis-full"
            onPointerMove={point}
            onPointerLeave={() => setPointedAt(undefined)}
        >
            {pointedAt !== undefined && <Preview film={film} time={pointedAt} />}
            <Segments film={film} time={time} />
            <input
                type="range"
                className="timeline-slider"
                aria-label="Position"
                aria-valuetext={`${clockTime(time)} of ${clockTime(film.total)}`}
                min={0}
                max={film.total}
                step={0.01}
                value={time}
                onChange={(event) => moveTo(Number(event.target.value))}
            />
        </div>
    );
}

function Preview({ film, time }: { film: Film; time: number }) {
    const segment = film.segments[segmentIndexAt(film, time)];
    // Kept inside the line at both ends of it: half of its own width away from them.
    const left = `clamp(120px, ${(100 * time) / film.total}%, calc(100% - 120px))`;
    return (
        <div
            className="pointer-events-none absolute bottom-full z-2 mb-2 w-[240px] -translate-x-1/2 rounded-lg border border-rule bg-panel p-2 text-xs"
            aria-hidden="true"
            style={{ left }}
        >
            <Frame still>
                <Stage film={film} time={stillTime(segment)} />
            </Frame>
            <p className="mt-1 line-clamp-2">
                <b className="font-code text-accent">{clockTime(segment.start)}</b> {segment.captions[0]?.text}
            </p>
        </div>
    );
}

const Segments = ({ film, time }: { film: Film; time: number }) => (
    <div className="flex h-full items-center gap-[2px]" aria-hidden="true">
        {film.segments.map((segment) => {
            const length = segment.end - segment.start;
            return (
                <i
                    key={segment.start}
                    className={`basis-0 overflow-hidden rounded-sm bg-rule ${asksIn(segment) ? 'h-4' : 'h-[6px]'}`}
                    style={{ flexGrow: length }}
                >
                    <b
                        className="flex h-full bg-accent"
                        style={{ width: `${100 * share(time - segment.start, length)}%` }}
                    />
                </i>
            );
        })}
    </div>
);
