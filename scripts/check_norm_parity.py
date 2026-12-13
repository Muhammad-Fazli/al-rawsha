"""Check that the Python audio-key normaliser (scripts/arabic.py strip_marks) matches the one in src/lib/speech.js.

    python -X utf8 scripts/check_norm_parity.py

Parses the regex in speech.js `const norm = ...` and applies both to every string (Arabic text `a`) in
src/data/items.json plus a few edge cases. Exit 1 on drift. (Does not cover src/lib/text.js or TextNorm.php.)
"""
import json
import re
import sys

from _paths import DATA, ROOT
from arabic import strip_marks

src = (ROOT / "src" / "lib" / "speech.js").read_text(encoding="utf8")
m = re.search(r"const norm\s*=\s*\(\w+\)\s*=>\s*\w+\.replace\(/(\[[^/]*\])/g,\s*''\)(\.trim\(\))?", src)
if not m:
    sys.exit("could not find `const norm = ...replace(/[...]/g, '')` in src/lib/speech.js")
js_class = m.group(1)
js_trim = bool(m.group(2))
# Translate the JS \uXXXX escapes into a Python regex.
js_re = re.compile(re.sub(r"\\u([0-9a-fA-F]{4})", lambda x: chr(int(x.group(1), 16)), js_class))


def js_norm(s):
    s = js_re.sub("", s)
    return s.strip() if js_trim else s


def py_norm(s):
    return strip_marks(s).strip() if js_trim else strip_marks(s)


samples = [d["a"] for d in json.loads((DATA / "items.json").read_text(encoding="utf8")) if d.get("a")]
samples += ["مَرْحَبًا", "كَلَّا", "اٰـ", " ً ", "ـ", "x"]
bad = [s for s in samples if js_norm(s) != py_norm(s)]
print(f"speech.js regex: {js_class}{' + trim' if js_trim else ''}")
print(f"{len(samples)} strings compared, {len(bad)} differ")
for s in bad[:10]:
    print("  DIFF", repr(s), repr(js_norm(s)), repr(py_norm(s)))
sys.exit(1 if bad else 0)
