"""Clips for lesson sentences (ids L*): tashkeel/out/lessons*.json + Lebanese respell -> public/audio/<voice>/<id>.mp3,
then merges them into public/audio/manifest.json (normalised keys). Run AFTER edge_bulk2.py. Resumable."""
import asyncio, glob, json, re
from pathlib import Path
import edge_tts
from common import HERE as here, PUB as pub, MANIFEST, ITEMS, TASHKEEL_ARCHIVE, norm, respell as resp
tash = {}
for f in sorted(glob.glob(str(TASHKEEL_ARCHIVE / "out/lessons*.json"))): tash.update(json.load(open(f, encoding="utf-8")))
src = {}
for f in sorted(glob.glob(str(TASHKEEL_ARCHIVE / "in/lessons*.json"))):
    for x in json.load(open(f, encoding="utf-8")): src[x["id"]] = x["a"]
V = {"layla": "ar-LB-LaylaNeural", "rami": "ar-LB-RamiNeural"}
sem = asyncio.Semaphore(4); fails = []
async def one(v, i, t):
    f = pub / v / f"{i}.mp3"
    if f.exists() and f.stat().st_size > 1000: return
    async with sem:
        for n in range(4):
            try: await edge_tts.Communicate(t, V[v], rate="-10%").save(str(f)); return
            except Exception: await asyncio.sleep(2 * (n + 1))
    fails.append((v, i))
async def main():
    print(len(src), "lesson lines,", len(tash), "vowelled", flush=True)
    await asyncio.gather(*(one(v, i, resp(tash.get(i, a))) for v in V for i, a in src.items()))
    man = json.loads((MANIFEST).read_text(encoding="utf-8"))
    for i, a in src.items():
        if all((pub / v / f"{i}.mp3").exists() for v in V): man.setdefault(norm(a), i)
    (MANIFEST).write_text(json.dumps(man, ensure_ascii=False), encoding="utf-8")
    print("done; failed", len(fails), "manifest", len(man), flush=True)
asyncio.run(main())
