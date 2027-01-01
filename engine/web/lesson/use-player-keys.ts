import { useEffect, useEffectEvent } from 'react';

const SKIP_SECONDS = 5;

/** Where the arrows and Space mean something else. The timeline alone has the same keys. */
const FIELDS = 'select, textarea, input:not(.timeline-slider)';
/** Where Space presses. On a line of the transcript that is left to Enter. */
const PRESSED_WITH_SPACE = 'button:not([data-transcript] *), a, summary';

type Player = { toggle(): void; moveBy(seconds: number): void };

export function usePlayerKeys({ toggle, moveBy }: Player): void {
    const press = useEffectEvent((event: KeyboardEvent) => {
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
        const target = event.target as Element;
        if (target.closest(event.key === ' ' ? `${FIELDS}, ${PRESSED_WITH_SPACE}` : FIELDS)) return;
        switch (event.key) {
            case ' ':
                // Held down it is one press; an arrow moves the lesson on and on.
                if (!event.repeat) toggle();
                break;
            case 'ArrowLeft':
                moveBy(-SKIP_SECONDS);
                break;
            case 'ArrowRight':
                moveBy(SKIP_SECONDS);
                break;
            default:
                return;
        }
        event.preventDefault();
    });
    useEffect(() => {
        const listener = (event: KeyboardEvent) => press(event);
        addEventListener('keydown', listener);
        return () => removeEventListener('keydown', listener);
    }, []);
}
