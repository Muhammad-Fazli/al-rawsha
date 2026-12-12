"""python check.py <name>  -> compares tashkeel/out3/<name>.json with in3/<name>.json; prints problems or OK."""
import json, re, sys
from pathlib import Path
d = Path(__file__).parent; n = sys.argv[1]
M = re.compile("[ً-ْٰ]"); s = lambda t: M.sub("", t)
src = {x["id"]: x["a"] for x in json.load(open(d / "in3" / f"{n}.json", encoding="utf-8"))}
out = json.load(open(d / "out3" / f"{n}.json", encoding="utf-8"))
bad = [i for i in src if i not in out or s(out[i]) != s(src[i])]
print("OK" if not bad else f"{len(bad)} bad: " + ", ".join(bad[:30]))
