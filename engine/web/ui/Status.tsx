import type { ReactNode } from 'react';
import type { Mark, Status as StatusText } from './status.ts';

/** Each is told from the others by its shape and not by its colour alone. */
const SHAPES: Record<Mark, ReactNode> = {
    free: <circle className="fill-accent stroke-none" cx="9" cy="9" r="6" />,
    planned: <circle cx="9" cy="9" r="7" strokeDasharray="2.5 3" />,
    line: (
        <>
            <circle cx="9" cy="9" r="7" />
            <path d="M9 5.2V9l2.6 1.6" />
        </>
    ),
    work: (
        <>
            <circle className="stroke-rule" cx="9" cy="9" r="7" />
            <path d="M9 2a7 7 0 0 1 7 7" />
        </>
    ),
    ready: (
        <>
            <circle className="fill-accent stroke-none" cx="9" cy="9" r="8" />
            <path className="fill-ground stroke-none" d="M7.2 5.8v6.4L12.4 9z" />
        </>
    ),
    changed: (
        <>
            <circle cx="9" cy="9" r="7" />
            <path className="fill-accent stroke-none" d="M7.2 5.8v6.4L12.4 9z" />
        </>
    ),
    ask: (
        <>
            <circle className="fill-warm stroke-none" cx="9" cy="9" r="8" />
            <path className="stroke-ground" d="M9 4.8v5M9 12.6v.2" />
        </>
    ),
    fail: (
        <>
            <circle cx="9" cy="9" r="7" />
            <path d="M6.6 6.6l4.8 4.8M11.4 6.6l-4.8 4.8" />
        </>
    ),
    done: <path d="M3.5 9.5l3.6 3.6 7.4-8" />,
    away: <circle cx="9" cy="9" r="6" />,
};

const LINES: Partial<Record<Mark, string>> = {
    planned: 'stroke-ink-dim',
    work: 'stroke-accent motion-safe:animate-turn',
    changed: 'stroke-accent',
    done: 'stroke-accent',
    fail: 'stroke-warm',
};

export const StatusMark = ({ mark, size = 18 }: { mark: Mark; size?: number }) => (
    <svg
        className={`flex-none fill-none ${LINES[mark] ?? 'stroke-ink-muted'}`}
        width={size}
        height={size}
        viewBox="0 0 18 18"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
    >
        {SHAPES[mark]}
    </svg>
);

/** A second line under what somebody reads first, in the lines it was written in. */
export const SmallPrint = ({ children }: { children: ReactNode }) => (
    <small className="mt-1 flex text-sm font-normal wrap-anywhere whitespace-pre-line text-ink-muted">{children}</small>
);

export function Status({ status: { mark, text, note } }: { status: StatusText }) {
    return (
        <span className="inline-flex min-w-0 items-start gap-3">
            <span className="flex h-6 items-center">
                <StatusMark mark={mark} />
            </span>
            <span>
                {text}
                {note && <SmallPrint>{note}</SmallPrint>}
            </span>
        </span>
    );
}
