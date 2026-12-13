# tts-compare: Edge TTS audio tools

Generates the clips in `public/audio/<voice>/<id>.mp3` (voices `layla` = ar-LB-LaylaNeural, `rami` = ar-LB-RamiNeural)
and the lookup `public/audio/manifest.json` (vowel-stripped Arabic text → clip id; the key is built like
`norm()` in `src/lib/speech.js`, see `scripts/arabic.py` and `scripts/check_norm_parity.py`).

Needs `pip install edge-tts`. Run from this folder with `python -X utf8 <script>`. All scripts are resumable
(existing clips above 1 KB are skipped). Shared paths, `norm` (manifest key) and `respell` (Lebanese pronunciation:
ق→ء ث→ت ذ→د ظ→ض) live in `common.py`.

## Kept scripts, in run order

1. `edge_bulk2.py`: one clip per item headword in `src/data/items.json`, both voices, tashkeel from `tashkeel/all.json`
   plus respell, rate -10%. Rewrites `manifest.json`.
2. `edge_lessons.py`: clips for lesson sentences (ids `L*`) from the vowelled batches `tashkeel/archive/out/lessons*.json`.
   Run after `edge_bulk2.py`; merges into the manifest.
3. `edge_layla_content.py`: Layla clips (`C<hash>`) for Arabic in `content/**/*.json` that has no clip yet; source text as is.
4. `edge_layla_new.py`: Layla-only clips for strings that had none (batches `tashkeel/archive/in2` + `out2`).
5. `edge_layla_revowel.py`: re-records Layla clips whose text was vowelled later (`tashkeel/archive/in3` + `out3`);
   finished ids are listed in `out3/_done.json`.

`tashkeel/RULES.md` is the brief for the vowelling agents; `tashkeel/all.json` is the merged id → vowelled text map.

## Archive

- `archive/`: early Edge experiments (`edge_generate.py`, `edge_pilot.py`, `edge_quality.py`, `edge_bulk.py`) and all run
  logs (`*.log`, git-ignored). They are historical: their paths assume the old folder layout (`here / "tashkeel/all.json"`,
  `samples.json`), so fix the paths before running one.
- `archive-fish/`: the earlier multi-provider pipeline (`generate.mjs`, `bulk.mjs`, `pilot.mjs`, `ping.mjs`, `samples.json`,
  `.env.example`) and its sample clips. Replaced by Edge. (`archive/edge_generate.py` also read `samples.json`.)
- `tashkeel/archive/`: finished vowelling batches (`in*`, `out*`), `check.py` and `level1.json`.
