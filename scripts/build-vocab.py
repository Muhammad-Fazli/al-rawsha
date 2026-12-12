"""Merge the Words-section vocabulary (content/vocab/) into the app data.

    python -X utf8 scripts/build-vocab.py

Run after scripts/build-level.py (levels 1, 2, 3). Safe to run again (idempotent).

What it does:
- src/data/topics.json and categories.json (phraseCats): from content/vocab/taxonomy.json.
- src/data/items.json:
  * content/vocab/bank-review.json is applied (delete / fix);
  * a duplicated id keeps its first item; later copies get a suffixed id;
  * every word and verb gets its topic `tp` from content/vocab/topic-map.json, its sub-topic `st` from
    subtopic-map.json and, when it repeats another word or is another form of a verb, `u` = the id of the
    word the Words section shows for it (repeat-map.json; lessons keep every item);
  * the new items (content/vocab/new-*.json, spec in NEW-ITEMS-SPEC.md) are added outside the lessons
    (level `l`, no `h`) with stable ids; one that repeats an item already in the bank is skipped.
- src/data/phrase-cats.json: the category of every expression and sentence (phrase-map.json + new items).
- src/data/meta.json: totals.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
VOCAB = ROOT / "content" / "vocab"
NEW_PREFIX = "v"  # ids of the new items; the bank's ids are digits + base36 and never start with a letter
KINDS = ("word", "idiom", "sentence", "verb")
HARAKAT = re.compile(r"[ً-ْٰـ]")


def load(path):
    return json.loads(Path(path).read_text(encoding="utf8"))


def save(name, data):
    (DATA / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


def norm(a):
    return re.sub(r"\s+", " ", HARAKAT.sub("", a)).strip()


taxonomy = load(VOCAB / "taxonomy.json")
topic_slugs = {t["slug"] for t in taxonomy["topics"]}
cat_slugs = {c["slug"] for c in taxonomy["phraseCats"]}
topic_map = load(VOCAB / "topic-map.json")
subtopic_map = load(VOCAB / "subtopic-map.json")
repeat_map = load(VOCAB / "repeat-map.json")
subs_of = {t["slug"]: {s["slug"] for s in t.get("subs", [])} for t in taxonomy["topics"]}
phrase_map = load(VOCAB / "phrase-map.json")
review = load(VOCAB / "bank-review.json")
errors = []

# 1. The bank: drop earlier runs' new items, apply the review, make ids unique.
items = []
seen = set()
for d in load(DATA / "items.json"):
    if d["id"].startswith(NEW_PREFIX) or d["id"] in review["delete"]:
        continue
    d.update(review["fix"].get(d["id"], {}))
    if d["id"] in seen:
        d["id"] += "b"
    seen.add(d["id"])
    if d["s"] in ("word", "verb"):
        d["tp"] = topic_map.get(d["id"])
        if d["tp"] not in topic_slugs:
            errors.append(f"{d['id']} {d['a']}: no topic")
    items.append(d)


def place(item):
    """Sub-topic and repeat link of a word or verb (D-53)."""
    for k in ("st", "u"):
        item.pop(k, None)
    st = subtopic_map.get(item["id"])
    if st:
        if st not in subs_of.get(item["tp"], ()):
            errors.append(f"{item['id']} {item['a']}: sub-topic {st} is not in {item['tp']}")
        item["st"] = st
    if repeat_map.get(item["id"]):
        item["u"] = repeat_map[item["id"]]

cats = {d["id"]: phrase_map.get(d["id"]) for d in items if d["s"] in ("idiom", "sentence")}
errors += [f"{i}: no phrase category" for i, c in cats.items() if c not in cat_slugs]

# 2. The new items, outside the lessons.
known = {(d["s"], norm(d["a"])) for d in items}
added = skipped = 0
for path in sorted(VOCAB.glob("new-*.json")):
    for n in load(path):
        key = (n["s"], norm(n["a"]))
        if key in known:
            skipped += 1
            continue
        known.add(key)
        phrase = n["s"] in ("idiom", "sentence")
        slug = n.get("pc") if phrase else n.get("tp")
        if n["s"] not in KINDS or slug not in (cat_slugs if phrase else topic_slugs) or n.get("l") not in (1, 2, 3):
            errors.append(f"{path.name} {n['a']}: bad kind, level or category")
            continue
        if len(n.get("ef", [])) > len(n.get("e", [])):
            errors.append(f"{path.name} {n['a']}: more translations than examples")
        item_id = NEW_PREFIX + hashlib.sha1(f"{key[0]}|{key[1]}".encode()).hexdigest()[:10]
        item = {"id": item_id, "a": n["a"], "m": n["m"], "s": n["s"], "l": n["l"], "e": n.get("e", [])}
        for k in ("ef", "pl", "p"):
            if n.get(k):
                item[k] = n[k]
        if phrase:
            cats[item_id] = slug
        else:
            item["tp"] = topic_map.get(item_id, slug)
        items.append(item)
        added += 1

ids = {d["id"] for d in items}
for d in items:
    if d["s"] in ("word", "verb"):
        place(d)
        if "u" in d and d["u"] not in ids:
            errors.append(f"{d['id']} {d['a']}: repeats unknown {d['u']}")

if errors:
    sys.exit("build-vocab: fix these first:\n" + "\n".join(errors[:50]) + (f"\n… {len(errors)} in all" if len(errors) > 50 else ""))

# 3. Write.
meta = load(DATA / "meta.json")
meta["total"] = len(items)
meta["counts"] = {k: sum(1 for d in items if d["s"] == k) for k in KINDS}
categories = load(DATA / "categories.json")
categories["phraseCats"] = [{"slug": c["slug"], "t": c["t"]} for c in taxonomy["phraseCats"]]

save("items.json", items)
save("meta.json", meta)
save("phrase-cats.json", cats)
(DATA / "categories.json").write_text(json.dumps(categories, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
(DATA / "topics.json").write_text(
    "[\n" + ",\n".join("  " + json.dumps({k: t[k] for k in ("slug", "t", "icon", "subs") if k in t}, ensure_ascii=False, separators=(",", ":"))
                       for t in taxonomy["topics"]) + "\n]\n",
    encoding="utf8",
)
print(f"items {len(items)}: new {added}, skipped as repeats {skipped}, deleted by review {len(review['delete'])}")
