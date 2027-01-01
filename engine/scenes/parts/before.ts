/**
 * The thing before this one when it is the same but for the fields that move: a light does not come over from an
 * unrelated scene of the same kind.
 */
export function sameBut<Thing extends object>(
    now: Thing | undefined,
    before: object | undefined,
    ...moving: (keyof Thing & string)[]
): Thing | undefined {
    const rest = (thing: object) =>
        JSON.stringify({ ...thing, ...Object.fromEntries(moving.map((field) => [field, undefined])) });
    return now && before && rest(before) === rest(now) ? (before as Thing) : undefined;
}
