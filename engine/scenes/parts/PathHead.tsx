import { ROOM } from './room.ts';
import { ADVANCE } from './text.ts';

const SIZE = 24;

/** The path a picture is about, over it, and a remark on it, such as a count. Of a path too long for both, the end. */
export function PathHead({ path, remark = '' }: { path: string; remark?: string }) {
    const room = Math.floor(ROOM.width / (SIZE * ADVANCE)) - remark.length - 2;
    return (
        <div className="path-head">
            {path.length > room ? `…${path.slice(1 - room)}` : path}
            {remark && <span>{remark}</span>}
        </div>
    );
}
