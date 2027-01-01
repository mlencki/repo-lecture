import { useState } from 'react';
import { readStored, store } from '../data/browser-storage.ts';

export const SPEEDS = [0.75, 1, 1.1, 1.2, 1.3, 1.5, 1.75, 2];

const KEY = 'speed';

function speedKept(): number {
    const kept = Number(readStored(KEY));
    return SPEEDS.includes(kept) ? kept : 1;
}

export function useSpeed() {
    const [speed, setSpeed] = useState(speedKept);
    const choose = (next: number) => {
        store(KEY, String(next));
        setSpeed(next);
    };
    return [speed, choose] as const;
}
