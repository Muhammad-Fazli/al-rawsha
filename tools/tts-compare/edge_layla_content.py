"""Layla clips for Arabic in content/ (books, grammar, level banks) that has no clip yet.
Source text as is (no AI vowelling) + Lebanese respell. Writes public/audio/layla/C<hash>.mp3, extends manifest. Resumable."""
import asyncio, glob, hashlib, json, re
from pathlib import Path
import edge_tts
here = Path(__file__).parent; root = here / "../.."; pub = root / "public/audio"
M = re.compile("[ً-ْٰ]")
norm = lambda s: M.sub("", s).strip()
resp = lambda t: t.replace("ق","ء").replace("ث","ت").replace("ذ","د").replace("ظ","ض")
man = json.loads((pub / "manifest.json").read_text(encoding="utf-8"))
jobs = {}
def walk(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ("ar", "a") and isinstance(v, str) and re.search("[ء-ي]", v):
                n = norm(v)
                if n and n not in man and n not in jobs: jobs[n] = ("C" + hashlib.md5(n.encode()).hexdigest()[:9], v)
            elif isinstance(v, (dict, list)): walk(v)
    elif isinstance(o, list):
        for x in o: walk(x)
for f in glob.glob(str(root / "content/**/*.json"), recursive=True):
    try: walk(json.load(open(f, encoding="utf-8")))
    except ValueError: pass
print(len(jobs), "clips", flush=True)
sem = asyncio.Semaphore(8); fails = []; done = {}
async def one(n, i, t):
    f = pub / "layla" / f"{i}.mp3"
    if f.exists() and f.stat().st_size > 1000: done[n] = i; return
    async with sem:
        for k in range(4):
            try: await edge_tts.Communicate(resp(t), "ar-LB-LaylaNeural", rate="-10%").save(str(f)); done[n] = i; return
            except Exception: await asyncio.sleep(2 * (k + 1))
    fails.append(i)
async def main():
    await asyncio.gather(*(one(n, i, t) for n, (i, t) in jobs.items()))
    m = json.loads((pub / "manifest.json").read_text(encoding="utf-8"))
    for n, i in done.items(): m.setdefault(n, i)
    (pub / "manifest.json").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
    print("done; failed", len(fails), "manifest", len(m), flush=True)
asyncio.run(main())
