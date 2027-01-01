import type { ReactNode } from 'react';

type Props = { title: string; lead: ReactNode; actions?: ReactNode };

export const ViewHeader = ({ title, lead, actions }: Props) => (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-[1_1_18rem]">
            <h1>{title}</h1>
            <p className="mt-3 text-lg text-ink-muted">{lead}</p>
        </div>
        {actions}
    </header>
);
