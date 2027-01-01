// The page starts in the first theme that suits the system of the viewer; what they choose is remembered. ?theme= in the
// address sets it for one visit: tests and the video export use that.
import { THEMES } from '../../shared/themes/index.ts';
import type { Theme } from '../../shared/themes/theme.ts';
import { readStored, store } from '../data/browser-storage.ts';

const KEY = 'theme';
const themeNamed = (id: string | null) => THEMES.find((theme) => theme.id === id);

export const currentTheme = () => document.documentElement.dataset.theme;

export function startTheme(): void {
    const scheme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    const asked = themeNamed(new URLSearchParams(location.search).get('theme'));
    const chosen = themeNamed(readStored(KEY));
    apply(asked ?? chosen ?? THEMES.find((theme) => theme.scheme === scheme) ?? THEMES[0]);
}

export function chooseTheme(id: string): void {
    apply(themeNamed(id) ?? THEMES[0]);
    store(KEY, id);
}

function apply(theme: Theme): void {
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.style.colorScheme = theme.scheme;
    for (const [token, colour] of Object.entries(theme.tokens)) root.style.setProperty(`--${token}`, colour);
}
