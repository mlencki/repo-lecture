import { useId } from 'react';

/**
 * The head of the arrows of one drawing: the drawing holds `head`, and each arrow ends with `markerEnd={end}`. Its id
 * is its own, for a page may show many drawings, and a name belongs to the first of them.
 */
export function useArrowHead(className?: string) {
    const id = useId();
    const head = (
        <defs>
            <marker
                id={id}
                className={className}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="9"
                markerHeight="9"
                orient="auto-start-reverse"
            >
                <path d="M0 0 10 5 0 10z" />
            </marker>
        </defs>
    );
    return { head, end: `url(#${id})` };
}
