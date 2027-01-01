# Contents of the image

The image `ghcr.io/mlencki/repo-lecture` contains the programs and packages repo-lecture depends on. It does not contain
repo-lecture itself. Each component has its own licence, listed in
[docs/dependencies.md](https://github.com/mlencki/repo-lecture/blob/main/docs/dependencies.md).

## Licence texts

| Component | Location in the image |
| --- | --- |
| Debian packages, including ffmpeg and Git | `/usr/share/doc/<package>/copyright` |
| Full texts of the GPL, the LGPL and others | `/usr/share/common-licenses` |
| Python packages, including phonemizer-fork | `/opt/venv/lib/python3.13/site-packages/*.dist-info` |
| npm packages | `/app/node_modules/<package>` |
| Chrome Headless Shell | `/opt/browsers/*/*/LICENSE.headless_shell` |

The package espeakng-loader bundles eSpeak NG without its licence text. eSpeak NG is licensed under the GPL, version 3 or
later, and shellcheck under the GPL, version 3. The text is in `/usr/share/common-licenses/GPL-3`.

## Source code

All components are unmodified. The source code of those under the GPL and the LGPL is available free of charge:

| Component | Source |
| --- | --- |
| Debian packages | <https://snapshot.debian.org>, by name and version. `dpkg-query -W -f '${source:Package} ${source:Version}\n'` in the image lists both. |
| eSpeak NG 1.52.0 | <https://github.com/espeak-ng/espeak-ng/tree/1.52.0>, built as <https://github.com/thewh1teagle/espeakng-loader> says |
| phonemizer-fork 3.3.2 | <https://pypi.org/project/phonemizer-fork/3.3.2/#files> |
| shellcheck 0.12.0 | <https://github.com/koalaman/shellcheck/tree/v0.12.0> |
| libsndfile and the other libraries in soundfile | <https://github.com/bastibe/libsndfile-binaries> |

If a source is missing or no longer available, open an issue at <https://github.com/mlencki/repo-lecture/issues> and it will
be provided.
