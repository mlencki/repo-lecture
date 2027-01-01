import type { CSSProperties, ReactNode } from 'react';
import type { Room } from './room.ts';
import { variablesOf } from './sizes.ts';

/** What is drawn in a smaller room, enlarged to the room of the scene, or to a column of it that begins at `left`. */
export function Enlarged({
    room,
    left = 0,
    className,
    children,
}: {
    room: Room;
    left?: number;
    className: string;
    children: ReactNode;
}) {
    const { width, height, scale, sizes } = room;
    const style = {
        ...variablesOf(sizes),
        '--scale': scale,
        position: 'absolute',
        left,
        top: 0,
        width,
        height,
        transform: `scale(${scale})`,
        transformOrigin: '0 0',
    } as CSSProperties;
    return (
        <div className={className} style={style}>
            {children}
        </div>
    );
}
