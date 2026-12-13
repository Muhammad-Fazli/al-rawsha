"""
Topic art for the vocabulary section: one flat illustration (200x200) and one
duotone glyph (24x24) per topic.

    python scripts/build-topic-art.py

Writes public/images/topics/<slug>.svg (with its disc)  [phrase categories: public/images/phrases/], public/images/topics/tile/<slug>.svg
(no disc, for the colored topic tiles) and public/images/topics/icons/<slug>.svg.

Style rules (keep them when adding topics):
  - flat shapes, no outlines, rounded ends; one soft background disc per scene
  - palette = the app tokens (brand green, fresh green, dallah brass, warm red)
    plus a few warm neutrals; no gradients
  - people: round head, two dot eyes, a small smile and blush, no noses
  - a Lebanese detail in every scene (finjan, dallah, man'oushe, triple arch, red roof)
  - glyphs: 24 grid, 1.8 stroke, currentColor, one shape filled at 18% for depth
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from topic_art import base, phrases, topics  # noqa: F401,E402  (the modules add their scenes to base.SCENES / base.PHRASE_SCENES)
from topic_art.base import GLYPHS, PHRASE_SCENES, SCENES  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "images", "topics")


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def main():
    for folder, scenes in (("topics", SCENES), ("phrases", PHRASE_SCENES)):
        root = os.path.join(ROOT, "..", folder)
        for slug, make in scenes.items():
            base.BARE = False
            write(os.path.join(root, f"{slug}.svg"), make())
            base.BARE = True
            write(os.path.join(root, "tile", f"{slug}.svg"), make())
            base.BARE = False
            if folder == "topics" and slug in GLYPHS:
                write(os.path.join(root, "icons", f"{slug}.svg"), GLYPHS[slug])
    print("wrote", len(SCENES), "topic scenes and", len(PHRASE_SCENES), "phrase scenes")


if __name__ == "__main__":
    main()
