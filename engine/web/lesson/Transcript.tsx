import { useEffect, useRef, useState } from 'react';
import { type Film, segmentIndexAt } from '../../shared/lesson/film.ts';
import { clockTime } from '../ui/times.ts';

type Props = { film: Film; time: number; moveTo(time: number): void };

export function Transcript({ film, time, moveTo }: Props) {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <details className="rounded-lg border border-rule" onToggle={(event) => setIsOpen(event.currentTarget.open)}>
            <summary className="px-4 py-2 text-ink-muted hover:text-ink">Transcript</summary>
            {isOpen && <Segments film={film} current={segmentIndexAt(film, time)} moveTo={moveTo} />}
        </details>
    );
}

function Segments({ film, current, moveTo }: { film: Film; current: number; moveTo: Props['moveTo'] }) {
    const list = useRef<HTMLOListElement>(null);
    const followed = useRef<Element>(undefined);
    useEffect(() => {
        const box = list.current;
        const line = box?.children[current] as HTMLElement | undefined;
        // Somebody who scrolled away from the line that played reads elsewhere, and is left there.
        if (box && line && (!followed.current || isInSight(followed.current, box)))
            // Only the list scrolls: `scrollIntoView` would take the page along, away from the stage.
            box.scrollTo({ top: line.offsetTop - line.offsetHeight });
        followed.current = line;
    }, [current]);
    return (
        <ol ref={list} data-transcript className="relative max-h-[20rem] overflow-auto border-t border-rule p-2">
            {film.segments.map(({ start, captions }, index) => (
                <li key={start}>
                    <button
                        type="button"
                        className="d-grid w-full cursor-pointer grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-2 rounded-md border-0 bg-transparent px-2 py-2 text-left text-ink-muted hover:text-ink aria-[current]:bg-lit aria-[current]:text-ink"
                        aria-current={index === current ? 'true' : undefined}
                        onClick={() => moveTo(start)}
                        // Firefox presses a button when Space is let go, whatever was done with the key before.
                        onKeyUp={(event) => event.key === ' ' && event.preventDefault()}
                    >
                        <span className="font-code text-xs">{clockTime(start)}</span>
                        {captions.map(({ text }) => text).join(' ')}
                    </button>
                </li>
            ))}
        </ol>
    );
}

function isInSight(line: Element, box: Element): boolean {
    const [inner, outer] = [line.getBoundingClientRect(), box.getBoundingClientRect()];
    return inner.bottom > outer.top && inner.top < outer.bottom;
}
