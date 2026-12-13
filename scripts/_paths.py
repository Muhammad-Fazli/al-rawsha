"""Shared paths and JSON helpers for the build scripts."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
CONTENT = ROOT / "content"
VOCAB = CONTENT / "vocab"


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf8"))


def load_data(name):
    return load_json(DATA / name)


def save_data(name, obj):
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
