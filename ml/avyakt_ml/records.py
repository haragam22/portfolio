"""content/projects/*.md -> records with stable IDs and deterministic embedding text."""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

import yaml

MAX_TEXT = 1200  # MiniLM truncates at 256 tokens; keep texts short and deterministic


@dataclass(frozen=True)
class Record:
    id: str
    parent: str
    kind: str  # "project" | "section"
    title: str
    heading: str
    side: str
    domain: str
    flagship: bool
    route: str
    text: str


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def clean_markdown(md: str) -> str:
    """Plain text from a markdown section: no table rules, pipes, emphasis or link syntax."""
    lines = []
    for line in md.splitlines():
        if re.fullmatch(r"\s*\|?\s*:?-{3,}.*", line):
            continue  # table separator row
        line = line.replace("|", " ")
        line = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", line)  # [text](url) -> text
        line = re.sub(r"[*_`#>]", "", line)
        line = re.sub(r"^\s*[-+]\s+", "", line)
        line = re.sub(r"\s+", " ", line).strip()
        if line:
            lines.append(line)
    return " ".join(lines)


def parse_project(path: Path) -> tuple[dict, list[tuple[str, str]]]:
    raw = path.read_text(encoding="utf-8")
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n(.*)$", raw, re.S)
    if not m:
        raise ValueError(f"{path.name}: no frontmatter")
    meta = yaml.safe_load(m.group(1))
    sections: list[tuple[str, str]] = []
    for block in re.split(r"(?m)^## ", m.group(2)):
        block = block.strip()
        if not block:
            continue
        heading, _, body = block.partition("\n")
        sections.append((heading.strip(), body.strip()))
    return meta, sections


def load_records(content_dir: Path) -> list[Record]:
    records: list[Record] = []
    for path in sorted((content_dir / "projects").glob("*.md")):
        meta, sections = parse_project(path)
        if meta.get("draft"):
            continue
        pid = meta["id"]
        common = dict(
            parent=pid,
            title=meta["title"],
            side=meta["side"],
            domain=meta["domain"],
            flagship=bool(meta["flagship"]),
            route=f"/work/{pid}",
        )
        tags = ", ".join(meta.get("tags", []))
        records.append(
            Record(id=pid, kind="project", heading="", text=f"{meta['title']}. {meta['oneLiner']} Topics: {tags}."[:MAX_TEXT], **common)
        )
        for heading, body in sections:
            text = clean_markdown(body)
            if len(text) < 20:
                continue
            records.append(
                Record(
                    id=f"{pid}/{slug(heading)}",
                    kind="section",
                    heading=heading,
                    text=f"{meta['title']}, {heading}: {text}"[:MAX_TEXT],
                    **common,
                )
            )
    ids = [r.id for r in records]
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate record ids")
    return records


def corpus_hash(records: list[Record]) -> str:
    h = hashlib.sha256()
    for r in records:
        h.update(f"{r.id}\x1f{r.text}\x1e".encode("utf-8"))
    return h.hexdigest()
