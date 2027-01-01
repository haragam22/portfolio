"""Cuts the trailer and the teaser from trailer/edit.json.

    python trailer/scripts/render.py [trailer|teaser] [--audio-only]

Picture: the film's own rendered frames (film/act<n>/f*.png) and the site captures, frame for frame at
24 fps. Sound: the site's score (public/audio), cut on bar lines and crossfaded.
"""

import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
TRAILER = ROOT / "trailer"
EDIT = json.loads((TRAILER / "edit.json").read_text(encoding="utf8"))
FPS = EDIT["fps"]
W, H = EDIT["size"]
BAND = EDIT["band"]
TOP = (H - BAND) // 2
BARS = np.array((1, 2, 3), np.float32)  # --bars #030201, as BGR
FADE = 9  # frames a title takes to come or go
RATE = 44100
TARGET_LUFS, PEAK_DB = -14.0, -1.5
OUTPUTS = {"trailer": "avyakt-trailer-1080p.mp4", "teaser": "avyakt-teaser-15s.mp4"}


def cut_points(shots: list[dict]) -> list[int]:
    """Frame numbers where shots begin, plus the end; rounded from the running time, so error never adds up."""
    at, out = 0.0, [0]
    for shot in shots:
        at += shot["seconds"]
        out.append(round(at * FPS + 1e-6))
    return out


def source(shot: dict, k: int) -> Path:
    n = round(shot["from"] * FPS) + 1 + k
    if shot["src"].startswith("act"):
        last = 914 if shot["src"] == "act3" else 714
        return ROOT / "film" / shot["src"] / f"f{min(n, last):04d}.png"
    return TRAILER / "captures" / shot["src"] / f"f{n:04d}.png"


def picture(shot: dict, k: int) -> np.ndarray:
    path = source(shot, k)
    img = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if img is None:
        raise FileNotFoundError(path)
    if shot["src"].startswith("act"):
        img = img[92:628]  # the film's 2.39:1 band
    if img.shape[:2] != (BAND, W):
        img = cv2.resize(img, (W, BAND), interpolation=cv2.INTER_LANCZOS4)
    return img.astype(np.float32)


def smooth(x: float) -> float:
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def render(name: str, sound: Path) -> None:
    cut = EDIT["cuts"][name]
    marks = cut_points(cut["shots"])
    total = marks[-1]
    cards = {}
    for t in cut["type"]:
        rgba = cv2.imread(str(TRAILER / "source/type" / f"{t['card']}.png"), cv2.IMREAD_UNCHANGED).astype(np.float32)
        cards[t["card"]] = (rgba[..., :3], rgba[..., 3:] / 255)
    out = TRAILER / "output" / OUTPUTS[name]
    ff = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-i", str(sound), "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-profile:v", "high", "-g", "48",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", str(out)],
        stdin=subprocess.PIPE,
    )  # fmt: skip
    jobs = [(shot, a, f) for shot, a, b in zip(cut["shots"], marks, marks[1:]) for f in range(a, b)]

    def compose(job: tuple[dict, int, int]) -> bytes:
        shot, a, f = job
        k = f - a
        img = picture(shot, k)
        if "in" in shot:
            img *= smooth((k + 1) / shot["in"])
        if "sink" in shot:
            start, end = shot["sink"]
            img *= 1 - smooth((k / FPS - start) / (end - start))
        frame = np.empty((H, W, 3), np.float32)
        frame[:] = BARS
        frame[TOP : TOP + BAND] = np.maximum(img, BARS)
        for t in cut["type"]:
            first, last = round(t["at"] * FPS), round(t["until"] * FPS)
            if first <= f < last:
                level = smooth(min(f - first + 1, last - f) / FADE)
                rgb, alpha = cards[t["card"]]
                frame += (rgb - frame) * alpha * level
        return np.clip(frame + 0.5, 0, 255).astype(np.uint8).tobytes()

    with ThreadPoolExecutor(6) as pool:  # a second of film at a time, so memory stays small
        for i in range(0, total, FPS):
            for data in pool.map(compose, jobs[i : i + FPS]):
                ff.stdin.write(data)
    ff.stdin.close()
    if ff.wait():
        raise SystemExit("ffmpeg failed")
    if name == "trailer":  # a lighter copy for uploading
        light = out.with_name("avyakt-trailer-linkedin.mp4")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(out), "-c:v", "libx264", "-preset", "medium", "-crf", "21",
             "-pix_fmt", "yuv420p", "-g", "48", "-c:a", "copy", "-movflags", "+faststart", str(light)],
            check=True,
        )  # fmt: skip
    print(f"{out.relative_to(ROOT)}: {total} frames, {total / FPS:.3f} s")


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBTP), as ffmpeg measures them."""
    log = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf8",
    ).stderr.split("Summary:")[1]  # fmt: skip
    return float(log.split("I:")[1].split()[0]), float(log.split("Peak:")[1].split()[0])


def ramp(n: int, up: bool) -> np.ndarray:
    x = np.linspace(0, np.pi / 2, n)
    return (np.sin(x) if up else np.cos(x))[:, None]


def score(name: str) -> Path:
    """One continuous mix. A new cue lands its first beat exactly on the cut; the old one leaves under it."""
    cut = EDIT["cuts"][name]
    n = lambda s: round(s * RATE)  # noqa: E731
    end = cut_points(cut["shots"])[-1] / FPS
    mix = np.zeros((n(end) + n(1), 2))
    sweep, _ = sf.read(ROOT / "public/audio/transition.flac")
    # The old cue fades from `early` before the cut to `post` after it, so its own next downbeat stays out of the way.
    pre, early, post, at = 0.12, 0.25, 0.12, 0.0
    for i, m in enumerate(cut["music"]):
        path = ROOT / "public/audio" / f"{m['cue']}.flac"
        loop, rate = sf.read(path)
        assert rate == RATE
        gain = 10 ** ((-16 - loudness(path)[0]) / 20)  # every cue enters the mix equally loud
        first, last = i == 0, i == len(cut["music"]) - 1
        lead, tail = (0 if first else pre), (0 if last else post)
        length = (end - at) if last else m["seconds"]
        idx = (np.arange(n(lead + length + tail)) + n(m["from"]) - n(lead)) % len(loop)  # the cues are seamless loops
        part = loop[idx] * gain
        if lead:
            part[: n(lead)] *= ramp(n(lead), True)
            s = n(at - 0.55)
            mix[s : s + len(sweep)] += sweep * gain
        else:
            part[: n(0.02)] *= ramp(n(0.02), True)
        if tail:
            part[-n(early + tail) :] *= ramp(n(early + tail), False)
        else:
            t = n(cut["tail"])
            part[-t:] *= (np.linspace(1, 0, t) ** 2)[:, None]
        s = n(at) - n(lead)
        mix[s : s + len(part)] += part
        at += m["seconds"]
    mix = mix[: n(end)]
    raw = TRAILER / "source" / f"{name}-mix.wav"
    sf.write(raw, mix, RATE, subtype="FLOAT")
    lufs, peak = loudness(raw)
    # One fixed gain, no compressor or limiter: the score keeps its own dynamics.
    gain = min(TARGET_LUFS - lufs, PEAK_DB - peak)
    sf.write(raw, mix * 10 ** (gain / 20), RATE, subtype="PCM_24")
    print(f"{name} mix: {end:.3f} s, {lufs + gain:.1f} LUFS, true peak {peak + gain:.1f} dBTP")
    return raw


if __name__ == "__main__":
    names = [a for a in sys.argv[1:] if a in EDIT["cuts"]] or list(EDIT["cuts"])
    for name in names:
        wav = score(name)
        if "--audio-only" not in sys.argv:
            render(name, wav)
