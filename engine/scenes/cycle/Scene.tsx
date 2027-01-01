import { easeLinear } from 'd3-ease';
import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { arrive, between, progress } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import './cycle.css';

const BOX = { width: 330, height: 100 };
const ROUND = { x: (ROOM.width - BOX.width) / 2 - 90, y: (ROOM.height - BOX.height) / 2 - 10 };

export function Scene({ scene, segment, before, time }: SceneProps<'cycle'>) {
    const { steps, centre, at } = scene;
    const count = steps.length;
    const same = sameBut(scene, before?.scene, 'at');
    // Counted in steps from the first. Where the same cycle before left the mark: after a whole round, where it began.
    const from = same ? (same.at ?? 1) - 1 : (at ?? 1) - 1;
    // The ring has one direction: from the last the mark goes on to the first.
    const place =
        at === undefined
            ? from + count * progress(time, segment.voice, segment.voice + segment.spoken, easeLinear)
            : between(from, at - 1 + (at - 1 < from ? count : 0), arrive(segment, time));
    const point = (step: number) => {
        const angle = (step / count) * 2 * Math.PI - Math.PI / 2;
        return { x: ROOM.width / 2 + ROUND.x * Math.cos(angle), y: ROOM.height / 2 + ROUND.y * Math.sin(angle), angle };
    };
    const mark = point(place);
    return (
        <div className="cycle">
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                <ellipse cx={ROOM.width / 2} cy={ROOM.height / 2} rx={ROUND.x} ry={ROUND.y} />
                {steps.map((step, index) => {
                    const { x, y, angle } = point(index + 0.5);
                    const turn = (Math.atan2(ROUND.y * Math.cos(angle), -ROUND.x * Math.sin(angle)) * 180) / Math.PI;
                    return (
                        <path
                            key={`${step.label}${index}`}
                            d="M-11 -11L9 0L-11 11Z"
                            transform={`translate(${x} ${y}) rotate(${turn})`}
                        />
                    );
                })}
                <circle cx={mark.x} cy={mark.y} r={13} />
            </svg>
            {centre && <p>{centre}</p>}
            {steps.map((step, index) => {
                const { x, y } = point(index);
                const away = Math.abs((place % count) - index);
                // Lit while the mark is behind the box. The way round the other side may be the shorter.
                const strength = Math.max(0, 1 - 2.5 * Math.min(away, count - away));
                return (
                    <div
                        key={index}
                        className="turn-of"
                        data-current={at === index + 1}
                        style={{ left: x - BOX.width / 2, top: y - BOX.height / 2, ...BOX }}
                    >
                        <i style={{ opacity: strength }} />
                        <b>{step.label}</b>
                        {step.note && <span>{step.note}</span>}
                    </div>
                );
            })}
        </div>
    );
}
