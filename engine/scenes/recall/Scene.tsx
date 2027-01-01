import type { SceneProps } from '../index.ts';
import { answering } from '../parts/exercise.ts';
import { Options } from '../parts/Options.tsx';
import './recall.css';

/** What the viewer says of their own answer, once they see the real one. The first is kept as right. */
const SAID = ['I remember', 'I forgot'];
const REPLIES: unknown[] = [true, false];

/**
 * The viewer answers in their head and asks for the answer (the reply is then 'shown', which is not an answer yet),
 * and then says whether they knew it.
 */
export function Scene(props: SceneProps<'recall'>) {
    const { scene, film, reply, onReply } = props;
    const { open, after } = answering(props);
    const hidden = open && reply === undefined;
    const said = REPLIES.indexOf(reply) + 1;
    return (
        <div className="recall">
            <div className="eyebrow">From an earlier lesson</div>
            {/* A film made before the earlier lesson had a title to give still has its id. */}
            <p className="from">{film.earlier?.[scene.from] ?? scene.from}</p>
            <h2>{scene.question}</h2>
            {hidden ? (
                // The room of the answer, and in it the button that brings it.
                <div className="show">
                    <button type="button" className="onward" onClick={() => onReply?.('shown')}>
                        Show the answer
                    </button>
                </div>
            ) : (
                <p className="answer" style={open ? undefined : after}>
                    {scene.answer}
                </p>
            )}
            {/* The room of the two answers is kept from the start, so that nothing moves when they come. */}
            {onReply && (
                <div className="knew">
                    {(open ? !hidden : said > 0) && (
                        <Options
                            options={SAID}
                            lit={said}
                            shown={said ? 1 : 0}
                            onReply={open ? (option) => onReply(option === 1, option === 1) : undefined}
                        />
                    )}
                </div>
            )}
        </div>
    );
}
