"""Extend coverage: every unique item headword (src/data/items.json) gets a clip in both voices.
Variant C -10% (tashkeel + Lebanese respell). Writes public/audio/<voice>/<id>.mp3 and rewrites manifest.json
with keys normalised (all vowel marks + shadda stripped) — speech.js normalises the same way. Resumable."""
import asyncio, json, re
from pathlib import Path
import edge_tts
here = Path(__file__).parent
pub = here / "../../public/audio"
M = re.compile("[ً-ْٰ]")
norm = lambda s: M.sub("", s).strip()
resp = lambda t: t.replace("ق","ء").replace("ث","ت").replace("ذ","د").replace("ظ","ض")
tash = json.loads((here / "tashkeel/all.json").read_text(encoding="utf-8"))
items = json.loads((here / "../../src/data/items.json").read_text(encoding="utf-8"))
old = json.loads((pub / "manifest.json").read_text(encoding="utf-8"))
man = {}
for k, i in old.items(): man.setdefault(norm(k), i)
oldids = set(old.values())
todo = {}  # id -> text to speak
for it in items:
    k = norm(it["a"])
    if k and k not in man:
        man[k] = it["id"]; todo[it["id"]] = resp(tash.get(it["id"], it["a"]))
print(len(man), "keys;", len(todo), "new clips x 2 voices", flush=True)

V = {"layla": "ar-LB-LaylaNeural", "rami": "ar-LB-RamiNeural"}
sem = asyncio.Semaphore(8); fails = []; finished = set()
async def one(v, i, t):
    f = pub / v / f"{i}.mp3"
    if f.exists() and f.stat().st_size > 1000: finished.add((v, i)); return
    async with sem:
        for n in range(4):
            try: await edge_tts.Communicate(t, V[v], rate="-10%").save(str(f)); finished.add((v, i)); return
            except Exception: await asyncio.sleep(2 * (n + 1))
    fails.append((v, i))
def write_manifest():
    # Only keys whose clip is finished in BOTH voices (old keys already were).
    ok = {k: i for k, i in man.items() if i in oldids or all((v, i) in finished for v in V)}
    (pub / "manifest.json").write_text(json.dumps(ok, ensure_ascii=False), encoding="utf-8")
    return ok
async def ticker():
    while True:
        await asyncio.sleep(30); write_manifest()
async def main():
    t = asyncio.create_task(ticker())
    await asyncio.gather(*(one(v, i, tx) for i, tx in todo.items() for v in V))
    t.cancel()
    ok = write_manifest()
    print("done; failed", len(fails), "manifest", len(ok), flush=True)
asyncio.run(main())
