"""film/encode.py: per-act band-cropped H.264, posters and stills."""
import sys
from pathlib import Path

import pytest

FILM = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(FILM))
import encode  # noqa: E402


def test_video_args_crop_grade_gop_and_web_flags():
    a = encode.ffmpeg_args(1, 26, 12)
    vf = a[a.index('-vf') + 1]
    assert 'crop=1280:536:0:92' in vf
    assert 'eq=contrast=1.05:saturation=1.0' in vf and 'vignette=angle=PI/5.5' in vf
    assert vf.endswith('format=yuv420p')
    for flag, val in [('-c:v', 'libx264'), ('-crf', '26'), ('-g', '12'), ('-movflags', '+faststart')]:
        assert a[a.index(flag) + 1] == val
    assert '-an' in a
    assert any(p.endswith('act1/f%04d.png') or p.endswith('act1\\f%04d.png') for p in a)


def test_still_is_the_middle_of_the_focus_hold():
    assert encode.still_frame({'focus': [204, 240]}) == 222
    assert encode.still_frame({'focus': [218, 255]}) == 236


def test_keyframe_every_2_frames_by_default_for_smooth_scrubbing():
    assert encode.GOP == 2


def test_each_act_has_its_tuned_crf():
    assert encode.CRF_BY_ACT == {1: 26, 2: 32, 3: 29}


def test_opener_is_4_s_in_or_the_first_pass_if_sooner():
    assert encode.opener_frame({'beats': [{'pass': [126, 186]}]}) == 96
    assert encode.opener_frame({'beats': [{'pass': [60, 100]}]}) == 60


def test_encode_writes_atomically(tmp_path):
    target = tmp_path / 'out.mp4'

    def boom(tmp):
        tmp.write_bytes(b'partial')
        raise RuntimeError('encoder died')

    with pytest.raises(RuntimeError):
        encode.atomic_write(target, boom)
    assert not target.exists()
    assert list(tmp_path.iterdir()) == []

    encode.atomic_write(target, lambda tmp: tmp.write_bytes(b'ok'))
    assert target.read_bytes() == b'ok'
    assert [p.name for p in tmp_path.iterdir()] == ['out.mp4']


def test_phone_args_centre_4_3_crop_640x480_played_not_scrubbed():
    a = encode.phone_args(2, 30, 'p.mp4')
    vf = a[a.index('-vf') + 1]
    assert vf.startswith('crop=960:720:160:0,') and 'scale=640:480' in vf and 'format=yuv420p' in vf
    assert a[a.index('-g') + 1] == '48'  # played forward, not seeked frame by frame
    assert '+faststart' in a and '-an' in a and a[-1] == 'p.mp4'
    assert a[a.index('-crf') + 1] == '30'


def test_phone_poster_is_the_same_4_3_crop():
    a = encode.phone_image_args(Path('f.png'), 'p.webp')
    assert a[a.index('-vf') + 1].startswith('crop=960:720:160:0,') and a[-1] == 'p.webp'


def test_frames_can_come_from_another_root(tmp_path):
    """--src: encode the patched preview frames (film/patched/act<n>) without touching film/act<n>."""
    for args in (encode.ffmpeg_args(2, 31, 2, src=tmp_path), encode.phone_args(2, 28, src=tmp_path)):
        src = args[args.index('-i') + 1]
        assert Path(src) == tmp_path / 'act2' / 'f%04d.png'
    assert Path(encode.ffmpeg_args(2, 31, 2)[encode.ffmpeg_args(2, 31, 2).index('-i') + 1]) == FILM / 'act2' / 'f%04d.png'
