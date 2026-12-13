"""Key-less audition of Azure's Lebanese neural voices through edge-tts (Edge "Read aloud" service).
For LISTENING TESTS ONLY — this is an unofficial endpoint; production audio should use the official Azure Speech API.
Run with:  python edge_generate.py      (needs: pip install edge-tts)
Writes out/edge-<voice>/NN.mp3 and out/index.html
"""
import asyncio, json, html
from pathlib import Path
import edge_tts

here = Path(__file__).parent
out = here / "out"
samples = json.loads((here / "samples.json").read_text(encoding="utf-8"))
voices = ["ar-LB-LaylaNeural", "ar-LB-RamiNeural"]


async def one(voice, s):
    d = out / f"edge-{voice}"
    d.mkdir(parents=True, exist_ok=True)
    f = d / f"{s['id']}.mp3"
    # slightly slower than default: clearer for learners
    await edge_tts.Communicate(s["text"], voice, rate="-10%").save(str(f))
    return f"edge-{voice}/{s['id']}.mp3"


async def main():
    res = {}
    for v in voices:
        res[v] = {}
        for s in samples:
            try:
                res[v][s["id"]] = await one(v, s)
                print(".", end="", flush=True)
            except Exception as e:  # keep going; show the failure in the page
                res[v][s["id"]] = None
                print(f"\n[{v} #{s['id']}] {e}")
        print(" ", v)

    rows = ""
    for s in samples:
        cells = "".join(
            f'<td>{"<audio controls preload=none src=%s></audio>" % res[v][s["id"]] if res[v][s["id"]] else "خطا"}</td>'
            for v in voices
        )
        rows += f'<tr><td><span class="k">{s["kind"]}</span><p lang="ar" dir="rtl">{html.escape(s["text"])}</p></td>{cells}</tr>\n'
    heads = "".join(f"<th>{v}</th>" for v in voices)
    (out / "index.html").write_text(
        f"""<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>مقایسه‌ی صداهای لبنانی</title>
<style>body{{font-family:system-ui,Tahoma;margin:16px;background:#f8f7f4;color:#1f2328}}table{{border-collapse:collapse;width:100%}}
th,td{{border:1px solid #e7e4de;padding:8px;text-align:center;vertical-align:middle;background:#fff}}th{{background:#f1efea}}
td:first-child{{text-align:start;min-width:140px}}p{{font-size:24px;margin:4px 0}}.k{{font-size:12px;color:#6a6f77}}audio{{width:190px;max-width:100%}}</style>
<h1>صداهای لبنانی Azure</h1>
<p style="font-size:14px">هر ردیف را با هر دو صدا گوش کن: طبیعی بودن، لهجه‌ی لبنانی (نه فصیح)، خوانش اعراب.</p>
<table><tr><th>متن</th>{heads}</tr>
{rows}</table></html>""",
        encoding="utf-8",
    )
    print("done")


asyncio.run(main())
