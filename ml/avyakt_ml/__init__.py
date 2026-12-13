"""Avyakt offline ML pipeline (docs/archive/technical-dots.md §4, §8)."""

SCHEMA_VERSION = 1
MODEL_ID = "sentence-transformers/all-MiniLM-L6-v2"
MODEL_REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"  # Apache-2.0
MODEL_DIM = 384
DECIMALS = 6  # every float in public/data is rounded to this, so rebuilds are byte-identical
