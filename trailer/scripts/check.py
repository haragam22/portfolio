"""Measures the finished files: streams, length, loudness, peaks, black frames and the music joins.

    python trailer/scripts/check.py
"""

import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "trailer/output"
EDIT = json.loads((ROOT / "trailer/edit.json").read_text(encoding="utf8"))


def run(*args: str) -> str:
    r = subprocess.run(args, capture_output=True, text=True, encoding="utf8")
    return r.stdout + r.stderr


for path in sorted(OUT.glob("*.mp4")):
    probe = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)))
    v, a = probe["streams"]
    print(f"\n{path.name}  {path.stat().st_size / 1e6:.1f} MB")
    print(f"  video {v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['r_frame_rate']} fps, {v['nb_frames']} frames, {float(v['duration']):.3f} s")
    print(f"  audio {a['codec_name']} {a['channels']} ch {a['sample_rate']} Hz, {float(a['duration']):.3f} s")
    log = run("ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vf", "blackdetect=d=0.04:pix_th=0.05", "-af", "ebur128=peak=true", "-f", "null", "-")
    s = log.split("Summary:")[1]
    print(f"  {s.split('I:')[1].split()[0]} LUFS, range {s.split('LRA:')[1].split()[0]} LU, true peak {s.split('Peak:')[1].split()[0]} dBTP")
    print("  black:", [line.split("] ")[1] for line in log.splitlines() if "black_start" in line] or "none")

for name, cut in EDIT["cuts"].items():
    x, r = sf.read(ROOT / f"trailer/source/{name}-mix.wav")
    m = x.mean(1)
    print(f"\n{name} mix, level around each music change (dB RMS per 0.25 s, -1 s to +1 s; | is the cut)")
    at = 0.0
    for a, b in zip(cut["music"], cut["music"][1:]):
        at += a["seconds"]
        lv = [20 * np.log10(np.sqrt((m[int((at + d) * r) : int((at + d + 0.25) * r)] ** 2).mean()) + 1e-9) for d in np.arange(-1, 1, 0.25)]
        print(f"  {a['cue']:>8} > {b['cue']:<8} {at:6.2f}  " + " ".join(f"{q:5.1f}" for q in lv[:4]) + "  | " + " ".join(f"{q:5.1f}" for q in lv[4:]))
    print(f"  last 0.05 s peak {abs(x[-int(0.05 * r):]).max():.5f}, clipped samples {(abs(x) >= 0.999).sum()}")
