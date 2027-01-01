/** The places of these in their right order, mixed. The mix depends on the texts alone: every time the same picture. */
export function shuffled(steps: string[]): number[] {
    // The texts seed a small generator of numbers (a hash, then a linear step each time).
    let seed = 2166136261;
    for (const text of steps)
        for (let at = 0; at < text.length; at++) seed = Math.imul(seed ^ text.charCodeAt(at), 16777619) >>> 0;
    const next = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
    const order = steps.map((_, index) => index);
    for (let last = order.length - 1; last > 0; last--) {
        const other = Math.floor(next() * (last + 1));
        [order[last], order[other]] = [order[other], order[last]];
    }
    // A mix that came out in the right order would give the answer away: the first step goes to the end.
    if (order.every((step, index) => step === index)) order.push(order.shift() as number);
    return order;
}
