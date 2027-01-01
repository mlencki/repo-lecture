import { memo, useEffect, useRef, useState } from 'react';
import { Stage } from '../../scenes/parts/Stage.tsx';
import type { Film } from '../../shared/lesson/film.ts';
import { Frame } from './Frame.tsx';

const NEAR = '600px';

/** A picture of one moment of a film. A page may hold a great many, so each is drawn when it comes near the window. */
export const Still = memo(function Still({ film, time }: { film: Film; time: number }) {
    const place = useRef<HTMLDivElement>(null);
    const [isNear, setIsNear] = useState(false);
    useEffect(() => {
        const element = place.current;
        if (!element) return;
        const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsNear(true), {
            rootMargin: NEAR,
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    return (
        <div ref={place}>
            <Frame still>{isNear && <Stage film={film} time={time} />}</Frame>
        </div>
    );
});
