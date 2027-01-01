import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { dimmed, since } from '../parts/motion.ts';
import { printed } from '../parts/numbers.ts';
import { pointing } from '../parts/pointing.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest, widthOf } from '../parts/text.ts';
import './chart.css';

const SIZES = {
    title: { size: 24, line: 36, weight: 600, spacing: 0.1 },
    name: { size: 24, line: 64 },
    value: { size: 23, line: 64, mono: true },
    head: 60,
} satisfies Sizes;
const [AFTER_NAME, AFTER_BAR] = [24, 16];
/** What a name may be wider than its letters add up to. */
const SPARE = 4;
const LEAST = 640;

export function Scene({ scene, segment, before, time }: SceneProps<'chart'>) {
    // Bars that stood on the stage a moment ago do not grow again: the chart before was this one, lit elsewhere.
    const { drawn, stood } = pointing({ scene, segment, before, time }, scene.bars.length);
    const most = Math.max(...scene.bars.map((bar) => bar.value));
    const height = (scene.title ? SIZES.head : 0) + scene.bars.length * SIZES.name.line;
    const numberOf = (value: number) => [printed.format(value), scene.unit].filter(Boolean).join(' ');
    const names =
        SPARE +
        widest(
            scene.bars.map(({ label }) => label),
            SIZES.name,
        );
    const numbers = widest(
        scene.bars.map(({ value }) => numberOf(value)),
        SIZES.value,
    );
    const left = names + AFTER_NAME;
    const title = widthOf(scene.title?.toUpperCase() ?? '', SIZES.title);
    const needed = left + Math.max(title, LEAST + AFTER_BAR + numbers);
    const room = roomFor(SIZES, (width) => (width < needed ? Infinity : height));
    const longest = room.width - left - AFTER_BAR - numbers;
    return (
        <Enlarged room={room} className="chart">
            <div className="bars" style={{ top: room.top }}>
                {scene.title && (
                    <div className="eyebrow" style={{ paddingLeft: left }}>
                        {scene.title}
                    </div>
                )}
                {scene.bars.map((bar, index) => {
                    const { strength, lit } = drawn(index);
                    const grown = stood ? 1 : since(time, segment.voice + index * 0.08, 0.7);
                    const width = (bar.value / most) * longest * grown;
                    return (
                        <div className="bar-row" key={index} data-lit={lit}>
                            <div className="name" style={{ width: names, opacity: dimmed(0.6, strength) }}>
                                {bar.label}
                            </div>
                            <i className="start" style={{ left: left - 2 }} />
                            <div className="fill" style={{ left, width }}>
                                <span className="lit" style={{ opacity: strength }} />
                            </div>
                            <div className="value" style={{ left: left + width + AFTER_BAR, opacity: grown }}>
                                {numberOf(bar.value)}
                            </div>
                        </div>
                    );
                })}
            </div>
        </Enlarged>
    );
}
