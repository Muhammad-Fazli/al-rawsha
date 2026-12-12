"""Layla-only clips for strings that had none (tashkeel/in2 + out2 from the vowelling agents).
Writes public/audio/layla/<id>.mp3 and adds normalised keys to public/audio/manifest.json.
Resumable; processes whichever out2 batches exist, so it can be re-run as more batches land."""
import asyncio, glob, json, re
from pathlib import Path
import edge_tts
here = Path(__file__).parent; pub = here / "../../public/audio"
M = re.compile("[ً-ْٰ]")
norm = lambda s: M.sub("", s).strip()
resp = lambda t: t.replace("ق","ء").replace("ث","ت").replace("ذ","د").replace("ظ","ض")
jobs = {}  # id -> (key, text)
for f in sorted(glob.glob(str(here / "tashkeel/in2/*.json"))):
    # Vowelled by an agent when that batch finished; otherwise the source text as is (most is already vowelled).
    o = here / "tashkeel/out2" / Path(f).name
    try: out = json.load(open(o, encoding="utf-8")) if o.exists() else {}
    except ValueError: out = {}
    src = {x["id"]: x["a"] for x in json.load(open(f, encoding="utf-8"))}
    for i, a in src.items():
        v = out.get(i, a)
        if norm(v) != norm(a): v = a  # agent changed letters: fall back to the source text
        jobs[i] = (norm(a), resp(v))
print(len(jobs), "clips;", len(glob.glob(str(here / "tashkeel/out2/*.json"))), "batches vowelled by agents", flush=True)
sem = asyncio.Semaphore(8); fails = []; done = set()
async def one(i, t):
    f = pub / "layla" / f"{i}.mp3"
    if f.exists() and f.stat().st_size > 1000: done.add(i); return
    async with sem:
        for n in range(4):
            try: await edge_tts.Communicate(t, "ar-LB-LaylaNeural", rate="-10%").save(str(f)); done.add(i); return
            except Exception: await asyncio.sleep(2 * (n + 1))
    fails.append(i)
def write():
    man = json.loads((pub / "manifest.json").read_text(encoding="utf-8"))
    for i in done: man.setdefault(jobs[i][0], i)
    (pub / "manifest.json").write_text(json.dumps(man, ensure_ascii=False), encoding="utf-8"); return len(man)
async def tick():
    while True: await asyncio.sleep(30); write()
async def main():
    t = asyncio.create_task(tick())
    await asyncio.gather(*(one(i, tx) for i, (k, tx) in jobs.items()))
    t.cancel(); print("done; failed", len(fails), "manifest", write(), flush=True)
asyncio.run(main())
