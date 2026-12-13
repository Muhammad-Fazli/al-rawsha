"""Shared helpers and paths for the Edge TTS scripts in this folder."""
import sys
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE / "../.."
PUB = ROOT / "public/audio"
MANIFEST = PUB / "manifest.json"
ITEMS = ROOT / "src/data/items.json"
TASHKEEL = HERE / "tashkeel"
TASHKEEL_ARCHIVE = TASHKEEL / "archive"  # in*/ out*/ batch folders (finished vowelling batches)

# One normaliser for audio keys, shared with the build scripts (and mirrored by src/lib/speech.js).
sys.path.insert(0, str((HERE / "../../scripts").resolve()))
from arabic import strip_marks  # noqa: E402


def norm(s):
    """Manifest key: vowel marks and shadda stripped, trimmed (same as speech.js norm())."""
    return strip_marks(s).strip()


def respell(t):
    """Lebanese pronunciation for the Edge voice: ق→ء, ث→ت, ذ→د, ظ→ض."""
    return t.replace("ق", "ء").replace("ث", "ت").replace("ذ", "د").replace("ظ", "ض")
