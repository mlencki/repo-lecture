import { statSync } from 'node:fs';

export function fileFingerprint(file: string): string {
    const stat = statSync(file, { throwIfNoEntry: false });
    return stat ? `${stat.size}:${stat.mtimeMs}` : '';
}

/** An empty fingerprint says that nobody can tell whether it changed: the value is then made each time. */
export function createCache<Value>(): (key: string, fingerprint: string, make: () => Value) => Value {
    const all = new Map<string, { fingerprint: string; value: Value }>();
    return (key, fingerprint, make) => {
        const known = all.get(key);
        if (fingerprint && known?.fingerprint === fingerprint) return known.value;
        const value = make();
        all.set(key, { fingerprint, value });
        return value;
    };
}
