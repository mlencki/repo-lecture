import type { TextStyle } from './text.ts';

/** The texts and the lengths of a kind by their names: the layout is worked out from them, and the styles read them. */
export type Sizes = Record<string, TextStyle | number>;

/** The size of the smallest text that is not in capitals. */
export const smallestText = (sizes: Sizes): number =>
    Math.min(...Object.values(sizes).flatMap((size) => (typeof size === 'number' || size.capitals ? [] : [size.size])));

const fontOf = ({ size, line, weight = 400, mono }: TextStyle) =>
    `${weight} ${size}px / ${line}px var(--${mono ? 'mono' : 'sans'})`;

/** For the styles: `font: var(--font-name)` is the text called `name`, `var(--space-gap)` the length called `gap`. */
export const variablesOf = (sizes: Sizes): Record<`--${string}`, string> =>
    Object.fromEntries(
        Object.entries(sizes).map(([name, size]) =>
            typeof size === 'number' ? [`--space-${name}`, `${size}px`] : [`--font-${name}`, fontOf(size)],
        ),
    );
