"""Merge a rewritten level (content/level<N>.json) into the app data.

    python -X utf8 scripts/build-level.py 1
    python -X utf8 scripts/build-level.py 2

What it does for level N:
- src/data/lessons/l<N>.json: lesson bodies (dialogues, passages, grammar notes) from the content file.
- src/data/items.json:
  * the old items of level N move once to the new lesson on the same topic (`remap` in the content
    file; the old lesson number is kept as `o`);
  * items of earlier levels tagged `to: "N-h"` by a bank review move into lesson h of level N;
  * the teacher's bank review (content/level<N>-bank-review.json, if present) is applied:
    fix → new a / m, move → another lesson of level N, later → tagged `to`, delete → removed;
  * each lesson's 12–15 core words become items with `c` (their order in the «واژه» step).
    An old item of level N with the same Arabic (harakat ignored) gives its id, so Leitner
    progress survives, and its duplicates leave the bank.
- src/data/meta.json, topics.json, word-roles.json, phrase-cats.json are kept in step.

Safe to run again (idempotent). Run the levels in order (1, then 2, then 3).
Note: scripts/extract-data.mjs rebuilds everything from the legacy HTML and would undo all of this.
"""
import json
import re
import sys
from pathlib import Path

LEVEL = int(sys.argv[1]) if len(sys.argv) > 1 else 1
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
CONTENT = json.loads((ROOT / "content" / f"level{LEVEL}.json").read_text(encoding="utf8"))


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf8"))


def save(name, obj):
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


def norm(s):
    """Same idea as src/lib/text.js norm(): no harakat, unified letters, no punctuation."""
    s = re.sub("[ً-ْٰـ‌‏‎]", "", str(s))
    s = re.sub("[يى]", "ی", s).replace("ك", "ک")
    s = re.sub("[أإآٱ]", "ا", s).replace("ة", "ه")
    return re.sub(r"[؟?!.,،:؛\"«»()\-…]", "", s).strip()


def hash36(s):
    h = 5381
    for ch in s:
        h = ((h << 5) + h + ord(ch)) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    out = ""
    while True:
        h, r = divmod(h, 36)
        out = digits[r] + out
        if h == 0:
            return out


items = load("items.json")
roles = load("word-roles.json")
cats = load("phrase-cats.json")
ids = {d["id"] for d in items}

# 1. Arabic text written with Persian letters (ک, ی) → Arabic letters, everywhere.
for d in items:
    d["a"] = d["a"].replace("ک", "ك").replace("ی", "ي")
    d["e"] = [x.replace("ک", "ك").replace("ی", "ي").replace("گرسون", "غرسون") for x in d["e"]]

# 2. One-off fixes found while reviewing level 1 (kept so a re-run gives the same result).
DROP = {norm("كتير منيح موفّق انشالله"), norm("وداعا يا صديقي")}
FIX = {
    norm("سادق، سادقة، سادقين"): {"a": "صادق، صادقة، صادقين"},
    norm("ما بدّي اخصرَك كصديق"): {"a": "ما بدّي إخسرَك كرفيق", "m": "نمی‌خوام تو رو به‌عنوان دوست از دست بدم"},
    norm("ما بدّي اخصرِك كصديقة"): {"a": "ما بدّي إخسرِك كرفيقة", "m": "نمی‌خوام تو رو به‌عنوان دوست از دست بدم (به خانم)"},
    norm("هَیْدَا رْفیقِي الْمُفَضَّلَةْ"): {"a": "هَيْدا رْفيقي المْفَضَّل", "m": "این بهترین دوست منه"},
    norm("أنا احب أبي"): {"a": "أنا بحبّ بيّي", "m": "من بابامو دوست دارم"},
    norm("کان عم نضرب"): {"a": "كان عم ينضرب", "m": "داشت کتک می‌خورد"},
    norm("گرسون"): {"a": "غرسون"},
    norm("ما في إنسجام بينتنا"): {"a": "ما في انسجام بيناتنا", "m": "بینمون تفاهم نیست"},
}
kept = []
for d in items:
    k = norm(d["a"])
    if d["l"] == 1 and k in DROP:
        continue
    if k in FIX:
        d.update(FIX[k])
    kept.append(d)
items = kept

# 3. Old lesson numbers of this level → the new lesson on the same topic (only once: marked with `o`).
REMAP = {int(k): v for k, v in CONTENT["remap"].items()}
REMAP_VERB = {int(k): v for k, v in CONTENT.get("remap_verb", {}).items()}
for d in items:
    if d["l"] == LEVEL and not d.get("c") and not d.get("o"):
        d["o"] = d["h"]  # old lesson number, kept for reference
        to = REMAP_VERB.get(d["h"], REMAP[d["h"]]) if d["s"] == "verb" else REMAP[d["h"]]
        if isinstance(to, str):  # "2-9": the topic belongs to an earlier level's lesson; moved after the review
            d["_down"] = to
        else:
            d["h"] = to

# 3b. Items an earlier level's review sent here (`to: "2-9"`).
arrived = 0
for d in items:
    to = d.get("to", "")
    if to.startswith(f"{LEVEL}-"):
        d["l"], d["h"] = LEVEL, int(to.split("-")[1])
        del d["to"]
        arrived += 1

# 3c. The teacher's review of this level's old bank.
REVIEW_FILE = ROOT / "content" / f"level{LEVEL}-bank-review.json"
review = {r["id"]: r for r in json.loads(REVIEW_FILE.read_text(encoding="utf8"))} if REVIEW_FILE.exists() else {}
deleted = set()
kept = []
for d in items:
    r = review.get(d["id"])
    if r and d["l"] == LEVEL and not d.get("c"):
        if r["act"] == "delete":
            deleted.add(d["id"])
            continue
        if "a" in r:
            d["a"] = r["a"]
        if "m" in r:
            d["m"] = r["m"]
        if "s" in r:
            d["s"] = r["s"]
        if r["act"] == "move":
            d.pop("_down", None)
            d["l"], d["h"] = r.get("l", LEVEL), r["h"]  # `l`: down to an earlier level's lesson
        if r["act"] == "later":
            d["to"] = r["to"]
    kept.append(d)
items = kept
for d in items:
    if "_down" in d:
        d["l"], d["h"] = map(int, d.pop("_down").split("-"))

# 4. Core words of each new lesson.
mine_old = [d for d in items if d["l"] == LEVEL and not d.get("c")]
prev_core = {(d["h"], norm(d["a"])): d["id"] for d in items if d["l"] == LEVEL and d.get("c")}  # earlier run
reused = 0
core_new = []
missing_examples = []
for ls in CONTENT["lessons"]:
    h = ls["h"]
    lines = [ln["ar"] for s in ls["secs"] if s["k"] == "d" for ln in s["lines"]]
    lines += [x for s in ls["secs"] if s["k"] == "p" for x in s["ar"].split("\n")]
    for i, w in enumerate(ls["words"], 1):
        # Example sentences: lines of this lesson that contain the word (any of its «a / b» forms).
        forms = [norm(f) for f in w["a"].split(" / ") + w.get("x", [])]
        ex = [ln for ln in lines if any(f and f in norm(ln) for f in forms)][:2]
        if not ex:
            missing_examples.append(f"{h}: {w['a']}")
        same = [d for d in mine_old if norm(d["a"]) == norm(w["a"]) and not d.get("_used")]
        if (h, norm(w["a"])) in prev_core:
            item_id = prev_core[(h, norm(w["a"]))]
        elif same:
            reused += 1
            item_id = same[0]["id"]
        else:
            item_id = f"{LEVEL}{h:02d}{hash36(w['a'] + '|' + w['m'] + '|' + w['s'])}"
            while item_id in ids:
                item_id += "x"
        for d in same:
            d["_used"] = True  # the duplicates leave the bank: the core item replaces them
        ids.add(item_id)
        core_new.append({"id": item_id, "a": w["a"], "m": w["m"], "s": w["s"], "l": LEVEL, "h": h, "e": ex, "c": i})
        if w["s"] == "word":
            roles[item_id] = w["r"]
        if w["s"] in ("idiom", "sentence"):
            cats[item_id] = w["pc"]

core_ids = {d["id"] for d in core_new}
removed = {d["id"] for d in items if d.get("_used") and d["id"] not in core_ids} | deleted
# Drop this level's previous core items (re-runs) and the replaced duplicates, then add the fresh ones.
items = [d for d in items if not d.get("_used") and not (d["l"] == LEVEL and d.get("c")) and d["id"] not in core_ids]
first = next((i for i, d in enumerate(items) if not d.get("c")), len(items))
items = items[:first] + core_new + items[first:]  # core items of all levels stay at the front, in level order
for i in removed:
    roles.pop(i, None)
    cats.pop(i, None)

# 5. Lesson bodies.
save(f"lessons/l{LEVEL}.json", [{"t": ls["t"], "intro": ls["intro"], "secs": ls["secs"]} for ls in CONTENT["lessons"]])

# 6. meta.json: this level's lessons + all counts.
meta = load("meta.json")


def counts(xs):
    return {k: sum(1 for d in xs if d["s"] == k) for k in ("word", "idiom", "sentence", "verb")}


lv = meta["levels"][LEVEL - 1]
lv["intro"] = CONTENT["intro"]
lv["lessons"] = [{
    "h": ls["h"], "t": ls["t"], "intro": ls["intro"],
    "secs": [{"k": s["k"], "t": s["t"], **({"g": s["g"]} if s["k"] == "g" else {})} for s in ls["secs"]],
} for ls in CONTENT["lessons"]]
for level in meta["levels"]:
    for ls in level["lessons"]:
        mine = [d for d in items if d["l"] == level["l"] and d["h"] == ls["h"]]
        ls["count"], ls["counts"] = len(mine), counts(mine)
        core = sum(1 for d in mine if d.get("c"))
        if core:
            ls["core"] = core
        else:
            ls.pop("core", None)
meta["total"] = len(items)
meta["counts"] = counts(items)

# 7. Topics: the lessons of this level changed subjects. A listed slug gets this title and lesson
#    list (None removes the topic); other topics lose this level's lessons.
TOPICS = {
    1: {
        "t1": ("احوال‌پرسی، معرفی و خانواده", [[1, 1], [1, 2], [1, 5]]),
        "t2": ("آدرس، ساعت و کارهای روزانه", [[1, 8], [1, 9], [1, 10]]),
        "t3": ("اتاق، وسایل و داشتن", [[1, 3], [1, 4]]),
        "t5": None,
        "t6": ("خرید، غذا و مهمانی", [[1, 6], [1, 7], [2, 7], [2, 10]]),
    },
    2: {
        "t4": ("بدن و سلامت", [[2, 9], [3, 6]]),
        "t6": ("خرید، غذا و مهمانی", [[1, 6], [1, 7], [2, 7], [2, 10]]),
        "t7": ("فعل‌ها و زمان‌ها", [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [3, 1]]),
        "t8": ("خانه، اجاره و کارهای اداری", [[2, 4], [2, 8]]),
        "t9": ("سفر، هوا و محیط‌زیست", [[2, 3], [2, 6], [3, 2], [3, 3], [3, 8]]),
    },
    3: {
        "t4": ("بدن و سلامت", [[2, 9]]),
        "t7": ("فعل‌ها و زمان‌ها", [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [3, 1], [3, 2]]),
        "t9": ("سفر، هوا و محیط‌زیست", [[2, 3], [2, 6], [3, 2], [3, 3]]),
        "t10": ("دانشگاه، کار و رسانه", [[3, 4], [3, 5], [3, 6], [3, 7]]),
        "t11": ("احساسات، مناسبت‌ها و خداحافظی", [[3, 8], [3, 9], [3, 10]]),
    },
}.get(LEVEL, {})
out = []
for tp in load("topics.json"):
    if tp["slug"] in TOPICS:
        v = TOPICS[tp["slug"]]
        if v is None:
            continue
        tp["t"], tp["L"] = v
    else:
        tp["L"] = [x for x in tp["L"] if x[0] != LEVEL]
    if tp["L"]:
        out.append(tp)
for slug, v in TOPICS.items():  # a topic that does not exist yet
    if v and all(tp["slug"] != slug for tp in out):
        out.append({"slug": slug, "t": v[0], "icon": "heart", "L": v[1]})

save("items.json", items)
save("meta.json", meta)
save("word-roles.json", roles)
save("phrase-cats.json", cats)
(DATA / "topics.json").write_text(
    "[\n" + ",\n".join("  " + json.dumps(t, ensure_ascii=False, separators=(",", ":")) for t in out) + "\n]\n",
    encoding="utf8",
)

print(f"level {LEVEL}: items {len(items)}, core {len(core_new)}, old ids reused {reused}, "
      f"removed {len(removed)}, arrived from earlier levels {arrived}")
print("lessons (h, core, all):", [(ls["h"], ls.get("core"), ls["count"]) for ls in lv["lessons"]])
if missing_examples:
    print("no example line for:", missing_examples)
