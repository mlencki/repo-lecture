import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { moment, rise, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { type Sizes, variablesOf } from '../parts/sizes.ts';
import { sizeWithin } from '../parts/text.ts';
import { isHit } from './schema.ts';
import './ripple.css';

const SIZES = {
    change: { size: 30, line: 42, weight: 600 },
    name: { size: 26, line: 34, weight: 600 },
    note: { size: 24, line: 30 },
    value: { size: 26, line: 34, weight: 500, mono: true },
    does: { size: 24, line: 34, weight: 600 },
    total: { size: 28, line: 44 },
    named: 350,
    valued: 212,
} satisfies Sizes;
const APART = 14;
const CARD = { width: 400, height: 190 };
const [LEFT, FOOT] = [600, 70];

export function Scene({ scene, segment, before, time }: SceneProps<'ripple'>) {
    const { change, told, does, rest } = scene;
    const stood = continued(scene, before?.scene);
    const each = Math.min(116, (ROOM.height - FOOT) / told.length);
    const top = (ROOM.height - FOOT - each * told.length) / 2;
    const middle = (ROOM.height - FOOT) / 2;
    const at = (share: number, long = 0.5) => (stood ? 1 : since(time, moment(segment, share), long));
    const acting = told.filter(isHit).length;
    return (
        <div className="ripple" style={variablesOf(SIZES)}>
            <svg width={ROOM.width} height={ROOM.height} aria-hidden="true">
                {told.map((one, index) => {
                    const { name } = one;
                    const same = !isHit(one);
                    const y = top + (index + 0.5) * each;
                    const [sent, judged] = [
                        at(0.12 + (0.2 * index) / told.length, 0.6),
                        at(0.4 + (0.4 * index) / told.length),
                    ];
                    return (
                        <path
                            key={name}
                            data-lit={!same && judged > 0.5}
                            pathLength={1}
                            strokeDasharray={`${sent} 2`}
                            style={{ opacity: same ? 1 - 0.65 * judged : 1 }}
                            d={`M${CARD.width} ${middle}C${CARD.width + 110} ${middle} ${LEFT - 110} ${y} ${LEFT} ${y}`}
                        />
                    );
                })}
            </svg>
            <div className="card" style={{ ...CARD, top: middle - CARD.height / 2 }}>
                {change}
            </div>
            {told.map((one, index) => {
                const { name, note, before: old, now } = one;
                const come = stood ? undefined : rise(time, moment(segment, 0.12 + (0.2 * index) / told.length));
                const judged = at(0.4 + (0.4 * index) / told.length);
                const same = !isHit(one);
                const valueSize = Math.min(
                    ...[old, now].map((value = '') => sizeWithin(SIZES.valued - APART, value, SIZES.value)),
                );
                return (
                    <div
                        key={name}
                        className="one"
                        data-lit={!same && judged > 0.5}
                        style={{
                            left: LEFT,
                            top: top + index * each + 6,
                            height: each - 12,
                            transform: come?.transform,
                            opacity: (come?.opacity ?? 1) * (same ? 1 - 0.4 * judged : 1),
                        }}
                    >
                        <b>
                            {name}
                            {note && (
                                <small style={{ fontSize: sizeWithin(SIZES.named - APART, note, SIZES.note) }}>
                                    {note}
                                </small>
                            )}
                        </b>
                        {old !== undefined && (
                            <>
                                <code style={{ fontSize: valueSize }}>{old}</code>
                                <i>→</i>
                                <code style={{ fontSize: valueSize }}>{now}</code>
                            </>
                        )}
                        <span style={{ opacity: judged }}>{same ? rest : does}</span>
                    </div>
                );
            })}
            <p style={{ opacity: at(0.85) }}>
                {does}: <b>{acting}</b> of <b>{told.length}</b>
            </p>
        </div>
    );
}
