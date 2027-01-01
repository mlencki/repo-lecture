import './logo-lines.css';

const LINES = [0, 1, 2, 3, 4];

type Props = { state: 'planned' | 'making' | 'ready' | 'reading' };

export const LogoLines = ({ state }: Props) => (
    <div className="logo-lines" data-state={state} aria-hidden="true">
        {LINES.map((line) => (
            <i key={line} style={{ animationDelay: `${line * 0.12}s` }} />
        ))}
    </div>
);
