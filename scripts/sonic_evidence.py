"""Compile a SonicScript file with SonicScript's own compiler and save what it would play, plus its Mix Report.

    python scripts/sonic_evidence.py <sonic_script repo> <file.sonic> <out dir>

Needs the sonic_script requirements and matplotlib. Playback is replaced by capture; nothing else in the
compiler is touched. `humanize` uses random jitter, so the seed is fixed. Output: mix.wav, mix-report.png.
The shipped copies are public/evidence/sonicscript.{webp,mp3} (see docs/testing.md "Project evidence").
"""

import random
import sys
import types
from pathlib import Path

sys.dont_write_bytecode = True
repo, source, out = (Path(a).resolve() for a in sys.argv[1:4])
sys.path.insert(0, str(repo))

import matplotlib

matplotlib.use("Agg")
import numpy as np
import soundfile

device = types.ModuleType("sounddevice")
device.play = device.wait = device.stop = lambda *a, **k: None
sys.modules["sounddevice"] = device
random.seed(7)
np.random.seed(7)

from compiler import cli
from compiler.parser import get_parser
from compiler.runner import run_ast

audio = run_ast(get_parser().parse(source.read_text(encoding="utf-8")))
out.mkdir(parents=True, exist_ok=True)
soundfile.write(out / "mix.wav", np.asarray(audio, dtype="float32"), 44100)

# The same plot `sonic <file> -v` opens in a window, saved instead of shown.
plt = cli.plt
plt.style.use("dark_background")
plt.show = lambda *a, **k: plt.savefig(out / "mix-report.png", dpi=128)
real = plt.subplots


def subplots(*a, **k):
    fig, axes = real(*a, **k)
    fig.canvas.manager = types.SimpleNamespace(set_window_title=lambda t: None)
    return fig, axes


plt.subplots = subplots
cli.plot_mix(audio)
print(f"{len(audio) / 44100:.2f} s, peak {np.abs(audio).max():.2f}")
