import { FOOT, HEAD, heightOf, lengthOf, rowFor, sizeFor, WIDTH } from '../code/layout.ts';
import type { SceneProps } from '../index.ts';
import { FileBar, Row } from '../parts/CodeBlock.tsx';
import { moment, rise } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { rowsOf } from '../parts/text.ts';
import '../parts/code.css';
import './term.css';

const above = (meaning: string) => 80 + 16 + rowsOf(meaning, 1500, { size: 34 }) * 50 + 44;

export function Scene({ scene, segment, film, time }: SceneProps<'term'>) {
    const second = rise(time, moment(segment, 0.45));
    const [first, last] = scene.lines ?? [1, 0];
    const lines = scene.file ? film.code[scene.file].lines.slice(first - 1, last) : [];
    const size = sizeFor(
        Math.max(0, ...lines.map(lengthOf)),
        WIDTH.alone,
        lines.length,
        ROOM.height - above(scene.meaning) - HEAD - FOOT,
    );
    return (
        <div className="word">
            <h2>{scene.term}</h2>
            <p className="meaning">{scene.meaning}</p>
            {scene.file && (
                <div className="code" style={{ ...second, width: WIDTH.alone, height: heightOf(lines.length, size) }}>
                    <FileBar file={scene.file} width={WIDTH.alone} />
                    {lines.map((tokens, index) => {
                        const line = first + index;
                        return <Row key={line} line={line} tokens={tokens} top={index * rowFor(size)} size={size} />;
                    })}
                </div>
            )}
            {scene.example && (
                <div className="example" style={second}>
                    <div className="eyebrow">For example</div>
                    <p>{scene.example}</p>
                </div>
            )}
        </div>
    );
}
