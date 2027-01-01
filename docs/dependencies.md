# Packages and licences

repo-lecture is licensed under the [AGPL-3.0](../LICENSE), with an [exception](../NOTICE.md) for what you make with it. This
page lists its dependencies. Their versions are pinned in `package.json`, `uv.lock` and the `Dockerfile`.

## npm packages

| Package | Purpose | Licence |
| --- | --- | --- |
| `react` | Renders the page and the scenes. | MIT |
| `react-dom` | Runs React in the browser. | MIT |
| `@tanstack/react-query` | Loads server data for the page and keeps it up to date. | MIT |
| `vite` | Builds the page. | MIT |
| `@tailwindcss/vite` | Styles the page. The scenes have their own CSS. | MIT |
| `zod` | Validates every file and lesson, and provides their types. | MIT |
| `hono` | Routes the requests to the server. | MIT |
| `@hono/node-server` | Runs Hono on Node. | MIT |
| `@hono/zod-validator` | Validates requests with zod. | MIT |
| `commander` | Parses the commands and their options. | MIT |
| `@commander-js/extra-typings` | Types for commander. | MIT |
| `shiki` | Highlights code. | MIT |
| `d3-ease` | Easing for animations. | BSD-3-Clause |
| `@dagrejs/dagre` | Lays out boxes and arrows. | MIT |
| `d3-hierarchy` | Lays out the tiles of a heat map. | ISC |
| `d3-shape` | Draws curved arrows. | ISC |
| `@ast-grep/cli` | Finds the definitions in code, for many languages. | MIT |
| `image-size` | Reads the dimensions of an image. | MIT |
| `playwright` | Tests the page in a browser, and renders images and videos. | Apache-2.0 |
| `@axe-core/playwright` | Tests the accessibility of the page. | MPL-2.0 |
| `vitest` | Runs the other tests. | MIT |
| `yaml` | Reads YAML in the tests. | ISC |
| `typescript` | Checks the types. It does not compile the code. | Apache-2.0 |
| `@biomejs/biome` | Lints and formats the TypeScript code. | MIT or Apache-2.0 |
| `knip` | Finds unused files and packages. | ISC |
| `dependency-cruiser` | Checks the imports between folders. | MIT |
| `@types/node` | Types. | MIT |
| `@types/react` | Types. | MIT |
| `@types/react-dom` | Types. | MIT |
| `@types/d3-ease` | Types. | MIT |
| `@types/d3-hierarchy` | Types. | MIT |
| `@types/d3-shape` | Types. | MIT |

Their transitive dependencies have permissive licences or the MPL-2.0. None is under the GPL. npm does not install releases
less than a week old (`.npmrc`).

## Python packages for the voice

| Package | Purpose | Licence |
| --- | --- | --- |
| kokoro-onnx | Converts text to speech. | MIT |
| onnxruntime | Runs the speech model. | MIT |
| soundfile | Reads and writes audio. | BSD-3-Clause; the bundled libraries are under the LGPL |
| numpy | Joins pieces of audio. | BSD-3-Clause; the bundled libgfortran is under the GPL with an exception for this use |
| **phonemizer-fork** | Converts words to phonemes. | **GPL-3.0-or-later** |
| **espeakng-loader** | Bundles eSpeak NG, which phonemizer-fork uses. | not stated; **eSpeak NG is GPL-3.0-or-later** |

The other Python packages have permissive licences. The speech model, Kokoro-82M, is under Apache-2.0. It is downloaded when
the first lesson is built.

## Programs in the image

| Program | Purpose | Licence |
| --- | --- | --- |
| Node | Runs the tool. | MIT |
| Python | Runs the speech model. | PSF-2.0 |
| **ffmpeg** | Creates video and audio files. | **GPL**, as built by Debian |
| **git** | Reads the history of a project. | **GPL-2.0** |
| Chrome Headless Shell | Renders images and videos, and runs tests. | BSD-3-Clause and others |
| uv | Installs the Python packages. | MIT or Apache-2.0 |
| ruff | Checks the Python code. | MIT |
| **shellcheck** | Checks the shell scripts. | **GPL-3.0** |

The base image is Debian. The licence of each Debian package is in `/usr/share/doc/<package>/copyright`.

## Fonts and colours

The fonts are under the SIL Open Font License 1.1. Its text is next to them in `engine/web/fonts`. Some themes use the colours
of the code editor themes they are named after. These are all under the MIT licence: `engine/shared/themes/LICENCES.txt`.

## Redistribution

This is a summary, not legal advice.

- **This repository** does not contain any of the GPL programs.
- **The Docker image** contains them. [Contents of the image](image.md) lists where to find their licences and source code, as
  the GPL requires. The image includes a copy of that page. If you distribute a modified image, do the same for the
  components you add.
- **Videos and websites of a course** contain none of these programs. The parts of repo-lecture they include are covered by
  the exception, so you can share them. A website has the licences of its other components in its `licences/` folder. Code
  shown in a lesson keeps the licence of its project.
