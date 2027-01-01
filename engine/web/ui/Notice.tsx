import type { ReactNode } from 'react';

export const Notice = ({ children }: { children: ReactNode }) => (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-panel px-4 py-3">{children}</div>
);
