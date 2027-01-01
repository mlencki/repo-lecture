import type { ReactNode } from 'react';
import { LogoLines } from './LogoLines.tsx';

/** It comes a moment late, so that a quick answer does not flash it. */
export const Loading = ({ children }: { children: ReactNode }) => (
    <div
        className="d-grid min-h-[80dvh] animate-come place-content-center justify-items-center gap-6 text-ink-muted"
        role="status"
    >
        <div className="w-[4.5rem]">
            <LogoLines state="reading" />
        </div>
        <p>{children}</p>
    </div>
);
