import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, rise } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { heightOfText } from '../parts/text.ts';
import './compare.css';

const SIZES = {
    heading: { size: 32, line: 40, weight: 600 },
    point: { size: 27, line: 36 },
    verdict: { size: 30, line: 40 },
    between: 40,
    above: 28,
} satisfies Sizes;
const [PANEL, SIGN] = [74, 26];

export function Scene({ scene, segment, time }: SceneProps<'compare'>) {
    const sides = [
        { ...scene.left, from: segment.start },
        { ...scene.right, from: moment(segment, 0.35) },
    ];
    const heightOf = ({ heading, points }: { heading: string; points: string[] }, width: number) =>
        PANEL +
        heightOfText(heading, width, SIZES.heading) +
        points.reduce((sum, point) => sum + heightOfText(point, width - SIGN, SIZES.point) + 12, 8);
    const room = roomFor(SIZES, (width) => {
        const side = (width - SIZES.between) / 2 - PANEL;
        const verdict = scene.verdict ? heightOfText(scene.verdict, width - 24, SIZES.verdict) + SIZES.above : 0;
        return Math.max(...sides.map((each) => heightOf(each, side))) + verdict;
    });
    return (
        <Enlarged room={room} className="compare">
            <div className="sides">
                {sides.map((side, index) => (
                    <div className="box" key={index} style={rise(time, side.from)}>
                        <h2>{side.heading}</h2>
                        <ul>
                            {side.points.map((point, place) => (
                                <li key={place}>{point}</li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            {scene.verdict && (
                <p className="verdict" style={rise(time, moment(segment, 0.75))}>
                    {scene.verdict}
                </p>
            )}
        </Enlarged>
    );
}
