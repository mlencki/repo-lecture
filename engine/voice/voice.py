"""Speaks the texts of a lesson with Kokoro, on this computer.

Reads one job as JSON on stdin: { voice, speed, lead, texts, pauses, cache, out }.
Writes the narration to `out`, and on stdout the times: { total, segments: [{ start, voice, spoken, end }] }.
A text spoken once is kept in `cache` under the hash of all that decides how it sounds.
"""

import hashlib
import json
import os
import sys
import tempfile
import urllib.request
from contextlib import contextmanager
from functools import cached_property
from pathlib import Path

import numpy as np
import soundfile as sf

MODEL_SOURCE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
# With their sha256: a file that is not the one the tool was made with is not kept.
FILES = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
SAMPLE_RATE = 24000
# The first caches were named without these, and are still used.
LEFT_OUT_OF_CACHE_NAME = {
    "en-us",
    "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}


def main() -> None:
    job = json.load(sys.stdin)
    voice = Voice(job["voice"], job["speed"], Path(job["cache"]))
    lead = round(job["lead"] * SAMPLE_RATE)
    pieces, segments, start = [], [], 0
    for number, (text, pause) in enumerate(zip(job["texts"], job["pauses"], strict=True), start=1):
        samples = voice.load_or_speak(text, number)
        rest = round(pause * SAMPLE_RATE)
        pieces += [silence(lead), samples, silence(rest)]
        end = start + lead + len(samples) + rest
        times = {"start": start, "voice": start + lead, "spoken": len(samples), "end": end}
        segments.append({name: count / SAMPLE_RATE for name, count in times.items()})
        start = end
    write_sound(job["out"], np.concatenate(pieces))
    json.dump({"total": start / SAMPLE_RATE, "segments": segments}, sys.stdout)


class Voice:
    def __init__(self, name: str, speed: float, cache: Path) -> None:
        self.name = name
        self.speed = speed
        # The names of the British voices begin with b.
        self.language = "en-gb" if name.startswith("b") else "en-us"
        self.cache = cache
        cache.mkdir(parents=True, exist_ok=True)

    def load_or_speak(self, text: str, segment_number: int) -> np.ndarray:
        cached = self.cache / f"{self.cache_name(text)}.wav"
        if cached.exists():
            return sf.read(cached, dtype="float32")[0]
        samples = self.speak(text)
        if not len(samples):
            raise SystemExit(
                f"segment {segment_number}: the voice has no sound for {json.dumps(text)}: write it as it is spoken"
            )
        write_sound(cached, samples)
        return samples

    def cache_name(self, text: str) -> str:
        parts = [part for part in (self.language, *FILES.values()) if part not in LEFT_OUT_OF_CACHE_NAME]
        return hashlib.sha256("|".join(map(str, [self.name, self.speed, text, *parts])).encode()).hexdigest()[:32]

    def speak(self, text: str) -> np.ndarray:
        model = self.model
        try:
            samples, rate = model.create(text, voice=self.name, speed=self.speed, lang=self.language)
        except ValueError as error:
            # Kokoro fails on a text without any sound with these words of numpy; any other ValueError is a fault.
            if "at least one array" in str(error):
                return silence(0)
            raise
        if len(samples) and rate != SAMPLE_RATE:
            raise SystemExit(f"the voice speaks at {rate} Hz, and {SAMPLE_RATE} was expected")
        return samples

    @cached_property
    def model(self):
        # Loading takes seconds, which a narration that is all in the cache does not need.
        from kokoro_onnx import Kokoro

        model = Kokoro(*download_missing_files())
        if self.name not in model.get_voices():
            raise SystemExit(f"there is no voice {self.name}: there are {', '.join(model.get_voices())}")
        return model


def silence(length: int) -> np.ndarray:
    return np.zeros(length, dtype="float32")


def write_sound(target: str | Path, samples: np.ndarray) -> None:
    with written_whole(target) as part:
        sf.write(part, samples, SAMPLE_RATE, format="WAV", subtype="PCM_16")


def download_missing_files() -> list[str]:
    folder = Path(os.environ.get("LECTURE_MODELS", "/models"))
    source = os.environ.get("LECTURE_MODEL_SOURCE", MODEL_SOURCE)
    for name, sha256 in FILES.items():
        if not (folder / name).exists():
            print(f"downloading {name}, once", file=sys.stderr)
            download(source + name, folder / name, sha256)
    return [str(folder / name) for name in FILES]


def download(url: str, target: Path, sha256: str) -> None:
    with written_whole(target) as part:
        digest = hashlib.sha256()
        # The time is for each piece, not for the whole file.
        with open(part, "wb") as file, urllib.request.urlopen(url, timeout=60) as answer:
            while chunk := answer.read(1 << 20):
                file.write(chunk)
                digest.update(chunk)
        if digest.hexdigest() != sha256:
            raise SystemExit(
                f"{target.name} is not the file this tool was made with (its sha256 differs); nothing was kept"
            )


@contextmanager
def written_whole(target: str | Path):
    """A name to write a file under, so that it is there whole or not at all, also with two writers at once."""
    handle, part = tempfile.mkstemp(dir=Path(target).parent, suffix=".part")
    os.close(handle)
    try:
        yield part
        # mkstemp makes a file only its maker can read.
        os.chmod(part, 0o644)
        os.replace(part, target)
    finally:
        if os.path.exists(part):
            os.remove(part)


if __name__ == "__main__":
    main()
