// The first theme of each scheme is the one a new viewer starts in. Faint texts of borrowed themes are stronger
// here; their licences are in LICENCES.txt.
import { catppuccin } from './catppuccin.ts';
import { contrast } from './contrast.ts';
import { daylight } from './daylight.ts';
import { dracula } from './dracula.ts';
import { forest } from './forest.ts';
import { githubDark } from './github-dark.ts';
import { githubLight } from './github-light.ts';
import { gruvbox } from './gruvbox.ts';
import { midnight } from './midnight.ts';
import { monokai } from './monokai.ts';
import { nightOwl } from './night-owl.ts';
import { nord } from './nord.ts';
import { oneDark } from './one-dark.ts';
import { paper } from './paper.ts';
import { solarized } from './solarized.ts';
import { stage } from './stage.ts';
import type { Theme } from './theme.ts';
import { tokyoNight } from './tokyo-night.ts';
import { vscodeDark } from './vscode-dark.ts';

export const THEMES: Theme[] = [
    stage,
    paper,
    midnight,
    daylight,
    forest,
    contrast,
    vscodeDark,
    githubDark,
    monokai,
    dracula,
    oneDark,
    tokyoNight,
    nightOwl,
    catppuccin,
    nord,
    gruvbox,
    solarized,
    githubLight,
];
