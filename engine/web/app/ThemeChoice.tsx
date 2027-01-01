import { useState } from 'react';
import { THEMES } from '../../shared/themes/index.ts';
import { Icon } from '../ui/Icon.tsx';
import { chooseTheme, currentTheme } from './theme.ts';

export function ThemeChoice() {
    const [theme, setTheme] = useState(currentTheme);
    const choose = (id: string) => {
        chooseTheme(id);
        setTheme(id);
    };
    return (
        <label className="flex items-center gap-3 px-3">
            <span className="flex text-ink-muted">
                <Icon name="palette" />
            </span>
            Theme
            <select className="min-w-0 flex-1" value={theme} onChange={(event) => choose(event.target.value)}>
                <Themes label="Dark" scheme="dark" />
                <Themes label="Light" scheme="light" />
            </select>
        </label>
    );
}

const Themes = ({ label, scheme }: { label: string; scheme: 'dark' | 'light' }) => (
    <optgroup label={label}>
        {THEMES.filter((theme) => theme.scheme === scheme).map(({ id, name }) => (
            <option key={id} value={id}>
                {name}
            </option>
        ))}
    </optgroup>
);
