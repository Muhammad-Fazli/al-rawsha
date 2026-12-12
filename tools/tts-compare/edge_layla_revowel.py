"""Re-record Layla clips whose text was vowelled later (tashkeel/out3). Overwrites public/audio/layla/<id>.mp3.
Only ids whose output keeps the source letters; finished ids go in out3/_done.json so a re-run skips them."""
import asyncio, glob, json, re
from pathlib import Path
import edge_tts
here = Path(__file__).parent; pub = here / "../../public/audio"; d = here / "tashkeel"
M = re.compile("[ً-ْٰ]"); s = lambda t: M.sub("", t)
resp = lambda t: t.replace("ق","ء").replace("ث","ت").replace("ذ","د").replace("ظ","ض")
donef = d / "out3/_done.json"; done = set(json.load(open(donef))) if donef.exists() else set()
jobs = {}
for f in sorted(glob.glob(str(d / "out3/[ws][0-9]*.json"))):
    try: out = json.load(open(f, encoding="utf-8"))
    except ValueError: continue
    for x in json.load(open(d / "in3" / Path(f).name, encoding="utf-8")):
        v = out.get(x["id"])
        if v and s(v) == s(x["a"]) and x["id"] not in done: jobs[x["id"]] = resp(v)
print(len(jobs), "clips to re-record", flush=True)
sem = asyncio.Semaphore(8); fails = []
async def one(i, t):
    tmp = pub / "layla" / f"{i}.tmp.mp3"
    async with sem:
        for k in range(4):
            try:
                await edge_tts.Communicate(t, "ar-LB-LaylaNeural", rate="-10%").save(str(tmp))
                if tmp.stat().st_size > 1000: tmp.replace(pub / "layla" / f"{i}.mp3"); done.add(i); return
            except Exception: await asyncio.sleep(2 * (k + 1))
    tmp.unlink(missing_ok=True); fails.append(i)
async def main():
    await asyncio.gather(*(one(i, t) for i, t in jobs.items()))
    json.dump(sorted(done), open(donef, "w"))
    print("done; failed", len(fails), flush=True)
asyncio.run(main())
