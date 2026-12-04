"""Quality A/B: text variant x speaking rate, both voices -> out/edge-quality/index.html (listening test only)."""
import asyncio, json, html, re, random
from pathlib import Path
import edge_tts
here = Path(__file__).parent
out = here / "out/edge-quality"; out.mkdir(parents=True, exist_ok=True)
tash = json.loads((here / "tashkeel/all.json").read_text(encoding="utf-8"))
items = {i["id"]: i for i in json.loads((here / "../../src/data/items.json").read_text(encoding="utf-8"))}
M = re.compile("[ً-ْٰ]")
resp = lambda t: t.replace("ق","ء").replace("ث","ت").replace("ذ","د").replace("ظ","ض")
random.seed(21)
by = {}
for i in tash:
    by.setdefault(items[i]["s"], []).append(i)
print({k: len(v) for k, v in by.items()})
pick = []
for kind, n in (("word", 6), ("idiom", 3), ("sentence", 3)):
    pool = [i for i in by.get(kind, []) if len(M.sub("", tash[i])) < 60]
    pick += random.sample(pool, min(n, len(pool)))
V = ["ar-LB-LaylaNeural", "ar-LB-RamiNeural"]
S = {  # name: (text fn, rate)
    "B +0%": (lambda i: tash[i], "+0%"),
    "B -10%": (lambda i: tash[i], "-10%"),
    "C +0%": (lambda i: resp(tash[i]), "+0%"),
    "C -10%": (lambda i: resp(tash[i]), "-10%"),
}
sem = asyncio.Semaphore(4)
async def one(v, k, i):
    f = out / f"{v[6:-6]}_{k.replace(' ', '').replace('%','')}_{i}.mp3"
    if not f.exists():
        async with sem:
            await edge_tts.Communicate(S[k][0](i), v, rate=S[k][1]).save(str(f))
    return f.name
async def main():
    jobs = {(i, v, k): asyncio.create_task(one(v, k, i)) for i in pick for v in V for k in S}
    await asyncio.gather(*jobs.values())
    rows = ""
    for i in pick:
        c = "".join(f'<td><audio controls preload=none src="{jobs[(i,v,k)].result()}"></audio></td>' for v in V for k in S)
        rows += f'<tr><td lang=ar dir=rtl>{html.escape(tash[i])}<br><small>{items[i]["s"]} · {html.escape(items[i]["m"][:30])}</small></td>{c}</tr>'
    h = "".join(f"<th>{v[6:-6]}<br>{k}</th>" for v in V for k in S)
    (out / "index.html").write_text(f'<!doctype html><meta charset=utf-8><html dir=rtl lang=fa><style>body{{font-family:Tahoma;margin:16px}}td,th{{border:1px solid #ddd;padding:6px;text-align:center}}table{{border-collapse:collapse}}small{{color:#777;font-size:13px}}td:first-child{{font-size:22px;min-width:160px}}audio{{width:130px}}</style><h2>مقایسهٔ کیفیت — متن (B بدون بازنویسی / C با بازنویسی) × سرعت</h2><table><tr><th>متن</th>{h}</tr>{rows}</table>', encoding="utf-8")
    print("done", len(pick))
asyncio.run(main())
