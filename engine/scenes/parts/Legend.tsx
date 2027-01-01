import { emphasis, type Pointed } from './pointing.ts';

/** What the numbers on a picture stand for, one under another beside it. `code` is the path it is about. */
export function Legend({ items, drawn }: { items: { label: string; code?: string }[]; drawn(index: number): Pointed }) {
    return (
        <ol className="numbered">
            {items.map(({ label, code }, index) => {
                const pointed = drawn(index);
                return (
                    <li
                        key={index}
                        data-lit={pointed.lit}
                        style={{ transform: pointed.come.transform, opacity: emphasis(pointed) }}
                    >
                        <span className="badge">{index + 1}</span>
                        <div>
                            {label}
                            {code && <code>{code}</code>}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
