import type { CSSProperties, ReactNode } from 'react';
import './task.css';

/** What an exercise asks, beside its code. The sentence of why has the style `after`; `under` is drawn below it. */
export function Task({
    kind,
    question,
    why,
    after,
    under,
    children,
}: {
    kind: string;
    question: string;
    why?: string;
    after: CSSProperties;
    under?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <div className="task">
            <div className="eyebrow">{kind}</div>
            <h2>{question}</h2>
            {children}
            {why && (
                <p className="why" style={after}>
                    {why}
                </p>
            )}
            {under}
        </div>
    );
}
