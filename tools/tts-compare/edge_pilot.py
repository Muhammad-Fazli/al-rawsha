"""Pilot: Edge ar-LB voices, 3 text variants per word -> out/edge-pilot/index.html (listening test only)."""
import asyncio, json, html, re, random
from pathlib import Path
import edge_tts

here = Path(__file__).parent
out = here / "out" / "edge-pilot"; out.mkdir(parents=True, exist_ok=True)
tash = json.loads((here / "tashkeel/all.json").read_text(encoding="utf-8"))
man = json.loads((here / "../../public/audio/manifest.json").read_text(encoding="utf-8"))
MARKS = re.compile("[ً-ْٰ]")
plain = {i: MARKS.sub("", t) for i, t in tash.items()}

def respell(t):  # Lebanese urban pronunciation, keeps diacritics
    t = t.replace("ق", "ء").replace("ث", "ت").replace("ذ", "د").replace("ظ", "ض")
    return t

random.seed(7)
ids = random.sample(sorted(tash), 20)
voices = ["ar-LB-LaylaNeural", "ar-LB-RamiNeural"]
variants = {"A-plain": lambda i: plain[i], "B-tashkeel": lambda i: tash[i], "C-tashkeel+respell": lambda i: respell(tash[i])}

async def one(v, var, i):
    f = out / f"{v}_{var}_{i}.mp3"
    if not f.exists():
        await edge_tts.Communicate(variants[var](i), v, rate="-10%").save(str(f))
    return f.name

async def main():
    rows = ""
    for i in ids:
        cells = ""
        for v in voices:
            for var in variants:
                try: cells += f'<td><audio controls preload=none src="{await one(v,var,i)}"></audio></td>'
                except Exception as e: cells += f"<td>خطا {html.escape(str(e))[:30]}</td>"
        rows += f'<tr><td lang=ar dir=rtl>{html.escape(plain[i])}<br><small>{html.escape(tash[i])}</small></td>{cells}</tr>\n'
        print(".", end="", flush=True)
    heads = "".join(f"<th>{v.split('-')[2][:-6]}<br>{k}</th>" for v in voices for k in variants)
    (out / "index.html").write_text(f"""<!doctype html><meta charset=utf-8><html lang=fa dir=rtl><title>Edge pilot</title>
<style>body{{font-family:system-ui,Tahoma;margin:16px}}td,th{{border:1px solid #ddd;padding:6px;text-align:center}}table{{border-collapse:collapse}}small{{color:#777;font-size:15px}}td:first-child{{font-size:22px}}audio{{width:150px}}</style>
<h2>پایلوت Edge ar-LB — ۲۰ کلمه</h2><table><tr><th>کلمه</th>{heads}</tr>{rows}</table>""", encoding="utf-8")
    print("done")
asyncio.run(main())
