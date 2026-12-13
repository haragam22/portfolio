import sys
from pathlib import Path

# Make `avyakt_ml` importable whether pytest runs from the repo root or from ml/.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
