import type { ReactNode } from 'react';
import type { Token } from '../../shared/lesson/film.ts';
import { namesOf } from '../trace/schema.ts';
import { CodeBlock } from './CodeBlock.tsx';
import { Enlarged } from './Enlarged.tsx';
import { ROOM, roomFor } from './room.ts';
import type { Sizes } from './sizes.ts';
import { widest } from './text.ts';
import './trace.css';

const COLUMN = { left: 1190, width: ROOM.width - 1190, height: ROOM.height };
const [NAME, ROUND] = [150, 68];
const SIZES = { value: { size: 24, line: 60, mono: true }, head: 46 } satisfies Sizes;
/** The least size of a value; a longer one is cut. */
const SMALLEST = 20;
/** The room kept under the values for what a scene puts there: a gap and one row of buttons. */
const UNDER = 100;

type Step = { line: number; values: Record<string, string> };

/**
 * Code with the line of step `at` lit, and the value of every variable after it. The light comes from `wasLine`, or
 * up in place. `under` is drawn below the values.
 */
export function Trace({
    file,
    window,
    steps,
    at,
    wasLine,
    move,
    code,
    width,
    under,
}: {
    file: string;
    window: [number, number];
    steps: Step[];
    at: number;
    wasLine?: number;
    move: number;
    code: Token[][];
    width: number;
    under?: ReactNode;
}) {
    const step = steps[at - 1];
    const lit = (line: number) => ({ file, lines: [line, line] as [number, number] });
    const names = namesOf(steps);
    // Without a prototype: a variable may be named like anything, `constructor` too.
    const values: Record<string, string> = Object.assign(
        Object.create(null),
        ...steps.slice(0, at).map((each) => each.values),
    );
    const height = SIZES.head + names.length * SIZES.value.line + (under ? UNDER : 0);
    const everyValue = steps.flatMap((each) => Object.values(each.values));
    const size = Math.max(
        SMALLEST,
        SIZES.value.size *
            Math.min(
                1,
                NAME / widest(names, SIZES.value),
                (COLUMN.width - NAME - ROUND) / Math.max(1, widest(everyValue, SIZES.value)),
            ),
    );
    const sizes = { ...SIZES, value: { ...SIZES.value, size } };
    const words = widest(everyValue, sizes.value);
    const room = roomFor(sizes, (width) => (NAME + ROUND + words > width ? Infinity : height), COLUMN);
    return (
        <div className="trace">
            <CodeBlock
                excerpt={lit(step.line)}
                was={wasLine === undefined ? undefined : lit(wasLine)}
                move={move}
                lines={code}
                width={width}
                window={window}
            />
            <Enlarged room={room} left={COLUMN.left} className="beside">
                <div className="values" style={{ top: room.top, height }}>
                    <div className="eyebrow">After line {step.line}</div>
                    {names.map((name) => {
                        const changed = Object.hasOwn(step.values, name);
                        return (
                            <div className="variable" key={name} data-changed={changed}>
                                {/* The mark of a change comes up with the step; a step of the same trace before it had its own. */}
                                <span className="light" style={{ opacity: changed ? move : 0 }} />
                                <span className="name">{name}</span>
                                <span className="value" style={{ opacity: changed ? move : 0.75 }}>
                                    {values[name] ?? ''}
                                </span>
                            </div>
                        );
                    })}
                    {under}
                </div>
            </Enlarged>
        </div>
    );
}
