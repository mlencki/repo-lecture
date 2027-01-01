# Everything the tool needs, in one image: Node, the voice in Python, a browser for frames, ffmpeg.
# GitHub publishes it, and `start` builds it where it cannot be downloaded. The code of the tool is mounted, not copied, so a
# change needs no build. A file copied here is named in `image_inputs` of `start` too.
FROM node:26-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg git python3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# The voice: Kokoro through kokoro-onnx, at the versions of uv.lock.
COPY --from=ghcr.io/astral-sh/uv@sha256:63f073253f2826c7776cfd6072c08003422c4ada0ed87c7edc734ad2358f2c7f /uv /usr/local/bin/uv
# The linters of the shell scripts and of the Python, one program each.
COPY --from=koalaman/shellcheck:v0.12.0@sha256:58f379f5dc85dd049c9795f66706745f7cf9c8638f5149f4a5b87c0d42de4149 /bin/shellcheck /usr/local/bin/shellcheck
COPY --from=ghcr.io/astral-sh/ruff:0.17.8@sha256:49a800f3cfca89f992186078528dc5b8d331c25256b215b598dabcaa982f98fb /ruff /usr/local/bin/ruff
ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_PYTHON_DOWNLOADS=never UV_LINK_MODE=copy
WORKDIR /app
COPY pyproject.toml uv.lock ./
# Only packages that come built: none may run a build script of its own while it is installed.
RUN uv sync --frozen --no-dev --no-cache --no-build

# No package may run a script of its own while it is installed.
COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts && npm cache clean --force

# Only the headless shell of Chromium, with the system libraries it needs. The ffmpeg beside it only records tests.
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
RUN npx playwright install --with-deps --only-shell chromium \
    && rm -rf /opt/browsers/ffmpeg-* /var/lib/apt/lists/*

# The target belongs to the user of the host; git must read it whoever runs the container.
RUN git config --system --add safe.directory '*' && mkdir /models && chmod 777 /models \
    && printf '#!/bin/sh\nexec node /app/engine/cli.ts "$@"\n' > /usr/local/bin/lecture && chmod +x /usr/local/bin/lecture

COPY tsconfig.json biome.json knip.jsonc .dependency-cruiser.mjs ./

# What whoever gets the image must be told of the licences in it.
COPY docs/image.md /usr/share/doc/repo-lecture/
LABEL org.opencontainers.image.source=https://github.com/mlencki/repo-lecture

ENV GIT_OPTIONAL_LOCKS=0 HOME=/tmp LECTURE_MODELS=/models PATH=/opt/venv/bin:/app/node_modules/.bin:$PATH
