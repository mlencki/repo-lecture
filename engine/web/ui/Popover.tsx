import type { ReactNode } from 'react';
import './popover.css';

type Props = {
    id: string;
    button: ReactNode;
    /** The name of the button, when what stands on it is no text. */
    label?: string;
    children: ReactNode;
};

/** A button and what opens under it. The browser closes it at Escape and at a press elsewhere. */
export const Popover = ({ id, button, label, children }: Props) => (
    <>
        <button
            type="button"
            className="flex min-h-control min-w-0 max-w-[46vw] cursor-pointer items-center gap-2 rounded-full border border-rule bg-transparent px-3 text-sm hover:bg-panel sm:max-w-[32rem]"
            popoverTarget={id}
            aria-label={label}
        >
            {button}
        </button>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: the links inside are what is pressed */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: a key pressed on a link is a click too */}
        <div
            id={id}
            className="popover-panel"
            popover="auto"
            onClick={(event) => (event.target as Element).closest('a') && event.currentTarget.hidePopover()}
        >
            {children}
        </div>
    </>
);
