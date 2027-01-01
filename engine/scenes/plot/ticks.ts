/**
 * From one round number to another, about as many as asked for. An axis of values above zero that come near it begins
 * at zero.
 *
 * Own code: the ticks of d3-array are rounded to the nearest step and not up to it, so old films would have other axes.
 */
export function ticksOf(values: number[], about: number): number[] {
    let [least, most] = [Math.min(...values), Math.max(...values)];
    if (least > 0 && least < most / 2) least = 0;
    if (least === most) [least, most] = [least - 1, most + 1];
    const rough = (most - least) / about;
    const size = 10 ** Math.floor(Math.log10(rough));
    const step = ([1, 2, 5, 10].find((each) => each * size >= rough) ?? 10) * size;
    const [from, to] = [Math.floor(least / step + 1e-9), Math.ceil(most / step - 1e-9)];
    // Counted in steps and rounded, so that 0.1 and 0.2 are 0.3 and nothing more.
    return Array.from({ length: to - from + 1 }, (_, index) => Number(((from + index) * step).toPrecision(12)));
}
