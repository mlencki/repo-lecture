import type { SceneProps } from '../index.ts';
import { continued } from '../parts/continued.ts';
import { between, moment, rise, since } from '../parts/motion.ts';
import { ROOM } from '../parts/room.ts';
import { ADVANCE, columns } from '../parts/text.ts';
import { type Piece, piecesOf } from './schema.ts';
import './template.css';

const SIDE = 40;
const [TEMPLATE, VALUES, RESULT] = [110, 290, 470];

function placed(pieces: Piece[]): { places: number[]; length: number } {
    let length = 0;
    const places = pieces.map(({ text }) => {
        const from = length;
        length += columns(text);
        return from;
    });
    return { places, length };
}

export function Scene({ scene, segment, before, time }: SceneProps<'template'>) {
    const { template, fill, code, means } = scene;
    const stood = continued(scene, before?.scene) !== undefined;
    const [empty, full] = [piecesOf(template), piecesOf(template, fill)];
    const [gaps, result] = [placed(empty), placed(full)];
    // One size for all of it, so that the eye can lay one line over the other.
    const size = Math.min(40, Math.floor((ROOM.width - 2 * SIDE) / (Math.max(gaps.length, result.length) * ADVANCE)));
    const wide = (count: number) => count * size * ADVANCE;
    const start = (length: number) => (ROOM.width - wide(length)) / 2;
    const values = moment(segment, stood ? 0 : 0.2);
    const move = since(time, moment(segment, 0.4), 0.9);
    const slots = full.flatMap((piece, index) => (piece.slot ? [{ ...piece, index }] : []));
    const breaks = slots.find(({ text }) => code && text.includes(code));
    return (
        <div className="template-of" style={{ fontSize: size }}>
            <div className="eyebrow" style={{ top: TEMPLATE - 66 }}>
                The template
            </div>
            <div className="text" style={{ top: TEMPLATE, left: start(gaps.length) }}>
                {empty.map((piece, index) => (
                    <span key={index} className={piece.slot && 'gap'}>
                        {piece.text}
                    </span>
                ))}
            </div>
            <div className="eyebrow" style={{ top: RESULT - 66, opacity: move }}>
                What comes out
            </div>
            <div className="text" style={{ top: RESULT, left: start(result.length), opacity: move }}>
                {full.map((piece, index) => (
                    <span key={index} style={{ visibility: piece.slot ? 'hidden' : undefined }}>
                        {piece.text}
                    </span>
                ))}
            </div>
            {slots.map(({ text, slot, index }) => {
                // From under its gap, not over the edge of the room, down into its place in the result.
                const middle = start(gaps.length) + wide(gaps.places[index] + columns(empty[index].text) / 2);
                const from = Math.min(ROOM.width - wide(columns(text)), Math.max(0, middle - wide(columns(text)) / 2));
                const to = start(result.length) + wide(result.places[index]);
                const cut = code ? text.indexOf(code) : -1;
                return (
                    <div
                        key={slot}
                        className="value"
                        style={{
                            left: between(from, to, move),
                            top: between(VALUES, RESULT, move),
                            opacity: rise(time, values).opacity,
                        }}
                    >
                        {text.slice(0, Math.max(0, cut))}
                        {cut >= 0 && <span className="breaks">{code}</span>}
                        {text.slice(cut < 0 ? 0 : cut + (code?.length ?? 0))}
                    </div>
                );
            })}
            {breaks && (
                <span
                    className="as-code"
                    style={{
                        left:
                            start(result.length) +
                            wide(
                                result.places[breaks.index] +
                                    columns(breaks.text.slice(0, breaks.text.indexOf(code ?? ''))) +
                                    columns(code ?? '') / 2,
                            ),
                        top: RESULT + 80,
                        opacity: move,
                    }}
                >
                    read as code
                </span>
            )}
            {means && (
                <p className="means" style={rise(time, Math.max(moment(segment, 0.65), moment(segment, 0.4) + 0.9))}>
                    {means}
                </p>
            )}
        </div>
    );
}
