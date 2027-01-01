import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { STAGE } from '../../scenes/parts/room.ts';

type Props = {
    children: ReactNode;
    /** Lies on the stage unscaled. */
    over?: ReactNode;
    /** A picture: nothing on it can be pressed or reached with the keyboard. */
    still?: boolean;
    onClick?(): void;
};

export function Frame({ children, over, still, onClick }: Props) {
    const frame = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);
    useLayoutEffect(() => {
        const element = frame.current;
        if (!element) return;
        const measure = () => setScale(element.clientWidth / STAGE.width);
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        measure();
        return () => observer.disconnect();
    }, []);
    return (
        // A link on the picture opens its page and leaves the lesson as it is. The buttons below do the same for the keyboard.
        // biome-ignore lint/a11y/noStaticElementInteractions: a click on the picture is a shortcut for the play button
        // biome-ignore lint/a11y/useKeyWithClickEvents: space plays and pauses, for the whole page
        <div
            className={`relative aspect-16/9 overflow-hidden rounded-lg border border-rule ${onClick ? 'cursor-pointer' : ''}`}
            ref={frame}
            onClick={(event) => (event.target as Element).closest('button, a, input') || onClick?.()}
        >
            <div
                className="absolute top-0 left-0 origin-top-left text-base"
                inert={still || Boolean(over)}
                aria-hidden={still}
                style={{ transform: `scale(${scale})` }}
            >
                {children}
            </div>
            {over && <div className="absolute inset-0">{over}</div>}
        </div>
    );
}
