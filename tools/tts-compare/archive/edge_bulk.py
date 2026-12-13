"""Bulk Edge ar-LB generation, variant C (Lebanese tashkeel + respell), both voices.
Writes out/edge-final/<voice>/<id>.mp3 (resumable). Does NOT touch public/audio."""
import asyncio, json, sys
from pathlib import Path
import edge_tts

here = Path(__file__).parent
tash = json.loads((here / "tashkeel/all.json").read_text(encoding="utf-8"))
man = json.loads((here / "../../public/audio/manifest.json").read_text(encoding="utf-8"))
voices = ["ar-LB-LaylaNeural", "ar-LB-RamiNeural"]

def respell(t):
    return t.replace("ق", "ء").replace("ث", "ت").replace("ذ", "د").replace("ظ", "ض")

items = {}
for text, i in man.items():
    items.setdefault(i, respell(tash.get(i, text)))
missing = [i for i in set(man.values()) if i not in tash]
print(f"{len(items)} clips, {len(missing)} without tashkeel (using manifest text)", flush=True)

sem = asyncio.Semaphore(4)
fails = []
async def one(v, i, t):
    f = here / "out/edge-final" / v / f"{i}.mp3"
    if f.exists() and f.stat().st_size > 1000: return
    f.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        for n in range(3):
            try:
                await edge_tts.Communicate(t, v, rate="-10%").save(str(f)); return
            except Exception as e:
                await asyncio.sleep(2 * (n + 1))
        fails.append((v, i))

async def main():
    await asyncio.gather(*(one(v, i, t) for v in voices for i, t in items.items()))
    print("done, failed:", len(fails), fails[:10], flush=True)
asyncio.run(main())
