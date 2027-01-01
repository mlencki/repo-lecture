import './options.css';
import { Press } from './Press.tsx';

/**
 * `lit` is lit as far as `shown` (0 to 1), counted from 1, and the others fade; `reply` is struck out when it is
 * another. With `onReply` each is a button.
 */
export function Options({
    options,
    lit,
    shown,
    reply,
    onReply,
    look,
}: {
    options: string[];
    lit: number;
    shown: number;
    reply?: unknown;
    onReply?(option: number): void;
    /** `beside`: smaller, for a column beside code. `code`: that, and each option is a piece of code. */
    look?: 'beside' | 'code';
}) {
    return (
        <ol className="options" data-look={look}>
            {options.map((option, index) => {
                const isSolution = index + 1 === lit;
                return (
                    <li key={index}>
                        <Press
                            press={onReply && (() => onReply(index + 1))}
                            className="option"
                            data-lit={isSolution && shown > 0}
                            data-wrong={reply === index + 1 && !isSolution}
                            style={{ opacity: isSolution || reply === index + 1 ? 1 : 1 - 0.6 * shown }}
                        >
                            {isSolution && <span className="light" style={{ opacity: shown }} />}
                            <span className="letter">{'ABCD'[index]}</span>
                            <span className="words">{option}</span>
                        </Press>
                    </li>
                );
            })}
        </ol>
    );
}
