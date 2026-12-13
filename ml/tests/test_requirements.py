"""Phase 1: the offline ML environment must be reproducible.

Every dependency in ml/requirements.txt and ml/requirements-dev.txt is pinned to an
exact version, so rebuilding artifacts later gives the same results.
"""
from pathlib import Path

import pytest

ML = Path(__file__).resolve().parents[1]


def _requirements(name: str) -> list[str]:
    lines = (ML / name).read_text(encoding="utf-8").splitlines()
    return [ln.strip() for ln in lines if ln.strip() and not ln.strip().startswith("#")]


@pytest.mark.parametrize("name", ["requirements.txt", "requirements-dev.txt", "requirements-embed.txt"])
def test_requirements_file_exists_and_is_not_empty(name: str) -> None:
    assert _requirements(name), f"{name} has no requirements"


@pytest.mark.parametrize("name", ["requirements.txt", "requirements-dev.txt", "requirements-embed.txt"])
def test_every_requirement_is_pinned_exactly(name: str) -> None:
    unpinned = [r for r in _requirements(name) if not r.startswith("-r ") and "==" not in r]
    assert unpinned == [], f"unpinned in {name}: {unpinned}"
