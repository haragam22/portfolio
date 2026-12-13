"""film/page_data.py: the film clock (src/data/film.json) and the per-act hotspot tracks."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM))
import page_data  # noqa: E402

NINE = ['deepsight', 'jal-drishti', 'markettrace', 'karigar', 'sonicscript', 'gallasaathi',
        'anchor', 'crescendo-defence', 'horizon']


def metas():
    return [json.loads((FILM / f'act{n}' / 'meta.json').read_text()) for n in (1, 2, 3)]


def test_band_edges_map_to_0_and_1():
    assert page_data.band_y(92 / 720) == 0
    assert page_data.band_y(628 / 720) == 1.0


def test_band_remap_keeps_offscreen():
    assert page_data.band_y(0) < 0
    assert page_data.band_y(1) > 1


def test_times_are_act_local_seconds():
    film, tracks = page_data.build(metas())
    b = film['acts'][0]['beats'][0]
    assert b['id'] == 'deepsight'
    assert b['pass'] == [round(125 / 24, 3), round(185 / 24, 3)]
    assert b['focus'] == [round(203 / 24, 3), round(239 / 24, 3)]
    first = tracks[0]['quads']['deepsight:screen'][0]
    assert first[0] == 0.0 and len(first) == 9


def test_acts_and_beats_in_film_order():
    film, tracks = page_data.build(metas())
    assert [a['n'] for a in film['acts']] == [1, 2, 3]
    assert [b['id'] for a in film['acts'] for b in a['beats']] == NINE
    assert film['acts'][2]['frames'] == 914
    assert film['acts'][0]['src'] == '/film/act1.mp4'
    assert film['acts'][0]['beats'][0]['still'] == '/film/stills/deepsight'
    assert film['acts'][1]['opener'] == '/film/posters/act2-opener'
    assert len(tracks) == 3


def test_track_values_are_rounded_to_3_decimals():
    _, tracks = page_data.build(metas())
    for t in tracks:
        for rows in list(t['quads'].values()) + list(t['boxes'].values()):
            for r in rows:
                assert all(round(v, 3) == v for v in r)


def _copy_metas(tmp: Path) -> Path:
    root = tmp / 'repo'
    for n in (1, 2, 3):
        (root / 'film' / f'act{n}').mkdir(parents=True)
        shutil.copy(FILM / f'act{n}' / 'meta.json', root / 'film' / f'act{n}' / 'meta.json')
    return root


def _run(root: Path, *args):
    return subprocess.run([sys.executable, str(FILM / 'page_data.py'), '--root', str(root), *args],
                          capture_output=True, text=True)


def test_check_needs_no_frames(tmp_path):
    root = _copy_metas(tmp_path)
    assert _run(root).returncode == 0
    r = _run(root, '--check')
    assert r.returncode == 0, r.stdout + r.stderr
    assert 'identical' in r.stdout


def test_check_fails_when_committed_data_differs(tmp_path):
    root = _copy_metas(tmp_path)
    _run(root)
    p = root / 'public' / 'film' / 'tracks-act2.json'
    data = json.loads(p.read_text())
    key = next(iter(data['quads']))
    data['quads'][key][0][1] += 0.5
    p.write_text(json.dumps(data))
    r = _run(root, '--check')
    assert r.returncode == 1
    assert 'tracks-act2.json' in r.stdout


def test_committed_outputs_are_current():
    r = subprocess.run([sys.executable, str(FILM / 'page_data.py'), '--check'], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
