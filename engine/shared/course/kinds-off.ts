export type SwitchedKinds = { kinds: string[]; on: boolean };

/** The kinds of scene that are off, once these are switched. */
export const withKindsSwitched = (off: string[] = [], { kinds, on }: SwitchedKinds): string[] =>
    on ? off.filter((kind) => !kinds.includes(kind)) : [...new Set([...off, ...kinds])];
