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
import math
import os

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "images", "topics")

# ── palette ────────────────────────────────────────────────────────────────
INK = "#2a241c"
CREAM = "#fffbf3"
GREEN = "#1f7a57"
GREEN_D = "#165c42"
LEAF = "#5f9e2f"
LEAF_D = "#3f7d2a"
BRASS = "#c8892a"
BRASS_L = "#e7b25a"
BRASS_D = "#9c6a1c"
GOLD = "#e0a93b"
RED = "#c0392b"
CORAL = "#e2674f"
TOMATO = "#d9432f"
LEMON = "#f2c230"
BLUE = "#3a7ca5"
BLUE_D = "#2c6187"
PLUM = "#6d3b74"
KRAFT = "#d9a86c"
KRAFT_D = "#c08d52"
SAND = "#f3e3c3"
SKIN = ["#f3c9a1", "#e2ad80", "#c98d5f"]
BLUSH = "#ee8f7b"
HAIR_DARK = "#3b2a20"
HAIR_BROWN = "#7a4a2a"
HAIR_AUBURN = "#b5562f"

BG = {
    "people": "#fbe3da",
    "relations": "#dcefe4",
    "food": "#f7ebcc",
    "produce": "#e5f0d6",
    "home": "#dcebf0",
}


def f(n):
    return f"{n:.1f}".rstrip("0").rstrip(".")


def svg(body, size=200, label=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" role="img" aria-label="{label}">'
        f"{body}</svg>\n"
    )


BARE = False  # tile variant: no disc, the tile's own color is the backdrop


def backdrop(slug, shadow=True):
    sh = (
        f'<ellipse cx="100" cy="177" rx="{70 if BARE else 74}" ry="{6 if BARE else 7}" fill="{INK}" opacity="{.1 if BARE else .08}"/>'
        if shadow else ""
    )
    if BARE:
        return sh
    return f'<circle cx="100" cy="100" r="92" fill="{BG[slug]}"/>' + sh


# ── people ─────────────────────────────────────────────────────────────────
# A person is drawn in local units: feet at y=0, top of the head near y=-128,
# shoulders at (±15, -88). Arms are given in world units (from the scene),
# converted here so a scaled child and a full-size adult can hold hands.

SHOULDER = (15, -88)


def arm_angle(dx, dy):
    """Rotation (deg) that turns a downward arm toward (dx, dy)."""
    return math.degrees(math.atan2(-dx, dy))


def person(x, y, s, *, shirt, pants=None, skin=SKIN[0], hair="short", hair_color=HAIR_DARK,
           dress=False, beard=False, arms=(None, None), holding=(None, None)):
    """arms: (left, right) world points the hands reach to, or None for at-rest arms.
    holding: an svg snippet drawn at each hand (in world coords, centered on the hand)."""
    out = []
    parts = []

    # back hair (long) goes behind everything
    if hair == "long":
        parts.append(
            f'<path d="M-19 -110 Q-21 -131 0 -130 Q21 -131 19 -110 L20 -84 Q13 -80 9 -87 L-9 -87 Q-13 -80 -20 -84 Z" fill="{hair_color}"/>'
        )

    # legs
    if dress:
        parts.append(f'<rect x="-9" y="-30" width="6" height="27" rx="3" fill="{skin}"/>')
        parts.append(f'<rect x="3" y="-30" width="6" height="27" rx="3" fill="{skin}"/>')
    else:
        parts.append(f'<rect x="-12" y="-54" width="10" height="51" rx="4" fill="{pants}"/>')
        parts.append(f'<rect x="2" y="-54" width="10" height="51" rx="4" fill="{pants}"/>')
    parts.append(f'<ellipse cx="-7.5" cy="-2.5" rx="7" ry="3.8" fill="{INK}"/>')
    parts.append(f'<ellipse cx="7.5" cy="-2.5" rx="7" ry="3.8" fill="{INK}"/>')

    # torso (+ skirt)
    parts.append(f'<path d="M-17 -50 V-80 Q-17 -92 -5 -92 H5 Q17 -92 17 -80 V-50 Z" fill="{shirt}"/>')
    if dress:
        parts.append(f'<path d="M-17 -60 L-23 -27 Q0 -22 23 -27 L17 -60 Z" fill="{shirt}"/>')
    else:
        parts.append(f'<rect x="-17" y="-56" width="34" height="5" fill="{INK}" opacity=".18"/>')

    # neck, head
    parts.append(f'<rect x="-4.5" y="-99" width="9" height="9" fill="{skin}"/>')
    parts.append(f'<rect x="-4.5" y="-94" width="9" height="3" fill="{INK}" opacity=".1"/>')
    parts.append(f'<circle cx="0" cy="-110" r="16" fill="{skin}"/>')

    # front hair
    cap = (
        "M-16.6 -108 Q-18 -129 0 -129 Q18 -129 16.6 -108 "
        "Q14 -117 6 -118 Q-2 -122 -9 -116 Q-13 -113 -16.6 -108 Z"
    )
    if hair in ("short", "bun", "pigtails", "long"):
        parts.append(f'<path d="{cap}" fill="{hair_color}"/>')
    if hair == "bun":
        parts.append(f'<circle cx="0" cy="-130" r="7" fill="{hair_color}"/>')
    if hair == "pigtails":
        parts.append(f'<circle cx="-18" cy="-112" r="6" fill="{hair_color}"/>')
        parts.append(f'<circle cx="18" cy="-112" r="6" fill="{hair_color}"/>')
        parts.append(f'<circle cx="-14" cy="-115" r="2.2" fill="{GOLD}"/>')
        parts.append(f'<circle cx="14" cy="-115" r="2.2" fill="{GOLD}"/>')
    if hair == "curly":
        bumps = "".join(
            f'<circle cx="{f(cx)}" cy="{f(cy)}" r="6.2" fill="{hair_color}"/>'
            for cx, cy in [(-12, -116), (-6, -123), (2, -125), (10, -121), (14, -114)]
        )
        parts.append(bumps)

    # face
    smile = CREAM if beard else INK
    if beard:
        parts.append(
            f'<path d="M-15.5 -108 Q-15 -93 0 -93 Q15 -93 15.5 -108 Q11 -101 0 -101 Q-11 -101 -15.5 -108 Z" fill="{hair_color}" opacity=".85"/>'
        )
    parts.append(f'<circle cx="-5.5" cy="-111" r="1.8" fill="{INK}"/>')
    parts.append(f'<circle cx="5.5" cy="-111" r="1.8" fill="{INK}"/>')
    parts.append(f'<circle cx="-10" cy="-104.5" r="2.8" fill="{BLUSH}" opacity=".45"/>')
    parts.append(f'<circle cx="10" cy="-104.5" r="2.8" fill="{BLUSH}" opacity=".45"/>')
    parts.append(
        f'<path d="M-4 -104 Q0 -100.5 4 -104" fill="none" stroke="{smile}" stroke-width="1.7" stroke-linecap="round"/>'
    )

    out.append(f'<g transform="translate({f(x)} {f(y)}) scale({s})">{"".join(parts)}</g>')

    # arms, in world coords, drawn over the torso
    sleeve = shade(shirt, 0.12)
    for side, target in ((-1, arms[0]), (1, arms[1])):
        sx, sy = x + side * SHOULDER[0] * s, y + SHOULDER[1] * s
        if target is None:
            tx, ty = sx + side * 5 * s, sy + 35 * s
        else:
            tx, ty = target
        length = math.hypot(tx - sx, ty - sy)
        a = arm_angle(tx - sx, ty - sy)
        w = 8.5 * s
        out.append(
            f'<g transform="rotate({f(a)} {f(sx)} {f(sy)})">'
            f'<rect x="{f(sx - w / 2)}" y="{f(sy - w / 2)}" width="{f(w)}" height="{f(length + w / 2)}" rx="{f(w / 2)}" fill="{sleeve}"/>'
            f"</g>"
        )
        out.append(f'<circle cx="{f(tx)}" cy="{f(ty)}" r="{f(4.8 * s)}" fill="{skin}"/>')
    for side, (target, thing) in enumerate(zip(arms, holding)):
        if target and thing:
            out.append(thing(*target))
    return "".join(out)


def shade(hex_color, amount):
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    r, g, b = (int(c * (1 - amount)) for c in (r, g, b))
    return f"#{r:02x}{g:02x}{b:02x}"


def meet(p1, r1, p2, r2, lower=True):
    """Where two arms of length r1, r2 from shoulders p1, p2 can meet (circle intersection)."""
    (x1, y1), (x2, y2) = p1, p2
    d = math.hypot(x2 - x1, y2 - y1)
    a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
    h = math.sqrt(max(r1 * r1 - a * a, 0))
    mx, my = x1 + a * (x2 - x1) / d, y1 + a * (y2 - y1) / d
    c1 = (mx + h * (y2 - y1) / d, my - h * (x2 - x1) / d)
    c2 = (mx - h * (y2 - y1) / d, my + h * (x2 - x1) / d)
    return max(c1, c2, key=lambda c: c[1]) if lower else min(c1, c2, key=lambda c: c[1])


def heart(cx, cy, s, color):
    return (
        f'<path transform="translate({f(cx)} {f(cy)}) scale({s})" '
        f'd="M0 6 C-9 0 -9 -8 -4.5 -8 C-2 -8 -0.6 -6.5 0 -5 C0.6 -6.5 2 -8 4.5 -8 C9 -8 9 0 0 6 Z" fill="{color}"/>'
    )


# ── scenes ─────────────────────────────────────────────────────────────────

def scene_people():
    """Family: father, mother and a small daughter holding both their hands."""
    ground = 174
    dad = dict(x=62, s=1.02)
    mom = dict(x=139, s=0.95)
    kid = dict(x=100.5, s=0.6)
    arm = 36

    def sh(p, side):
        return (p["x"] + side * SHOULDER[0] * p["s"], ground + SHOULDER[1] * p["s"])

    j1 = meet(sh(dad, 1), arm * dad["s"], sh(kid, -1), arm * kid["s"])
    j2 = meet(sh(kid, 1), arm * kid["s"], sh(mom, -1), arm * mom["s"])

    body = backdrop("people")
    body += heart(100, 70, 1.25, CORAL)
    body += heart(117, 47, 0.7, GOLD)
    body += person(dad["x"], ground, dad["s"], shirt=GREEN, pants="#4a3f35", skin=SKIN[1], hair="short",
                   hair_color=HAIR_DARK, beard=True, arms=(None, j1))
    body += person(mom["x"], ground, mom["s"], shirt=CORAL, dress=True, skin=SKIN[0], hair="long",
                   hair_color=HAIR_BROWN, arms=(j2, None))
    body += person(kid["x"], ground, kid["s"], shirt=GOLD, dress=True, skin=SKIN[0], hair="pigtails",
                   hair_color=HAIR_AUBURN, arms=(j1, j2))
    return svg(body, label="خانواده")


def finjan(cx, cy, band=GREEN, flip=False):
    """A small handle-less Arabic coffee cup, centered on a hand."""
    k = -1 if flip else 1
    return (
        f'<g transform="translate({f(cx)} {f(cy - 5)}) scale({k} 1)">'
        f'<path d="M-6.5 -6 H6.5 L5.2 3 Q0 6.5 -5.2 3 Z" fill="{CREAM}"/>'
        f'<rect x="-6" y="-3" width="12" height="2.6" fill="{band}"/>'
        f'<ellipse cx="0" cy="-6" rx="6.5" ry="1.6" fill="#5b3a22"/>'
        f"</g>"
    )


def scene_relations():
    """Friends: two friends raising little coffee cups — «صحتين»."""
    ground = 174
    a = dict(x=56, s=0.95)
    b = dict(x=144, s=0.95)
    sa = (a["x"] + 15 * a["s"], ground - 88 * a["s"])
    sb = (b["x"] - 15 * b["s"], ground - 88 * b["s"])
    reach = 36 * a["s"]
    # hands meet a little left and right of the middle, raised
    ha = (93.5, sa[1] - math.sqrt(max(reach ** 2 - (93.5 - sa[0]) ** 2, 0)))
    hb = (106.5, sb[1] - math.sqrt(max(reach ** 2 - (sb[0] - 106.5) ** 2, 0)))

    sparks = "".join(
        f'<path d="M{f(100 + 9 * math.sin(t))} {f(ha[1] - 14 - 9 * math.cos(t))} L{f(100 + 15 * math.sin(t))} {f(ha[1] - 14 - 15 * math.cos(t))}" stroke="{GOLD}" stroke-width="2.4" stroke-linecap="round"/>'
        for t in (-0.75, 0, 0.75)
    )
    bubble = (
        f'<g transform="translate(134 34)">'
        f'<rect x="-20" y="-13" width="40" height="24" rx="12" fill="{CREAM}"/>'
        f'<path d="M-8 9 L-14 18 L-1 10 Z" fill="{CREAM}"/>'
        + heart(0, -1, 0.72, CORAL)
        + "</g>"
    )
    dots = (
        f'<g transform="translate(60 34)">'
        f'<rect x="-17" y="-11" width="34" height="21" rx="10.5" fill="{GREEN}"/>'
        f'<path d="M6 8 L12 16 L0 9 Z" fill="{GREEN}"/>'
        + "".join(f'<circle cx="{dx}" cy="-0.5" r="2.2" fill="{CREAM}"/>' for dx in (-7, 0, 7))
        + "</g>"
    )
    body = backdrop("relations") + bubble + dots + sparks
    body += person(a["x"], ground, a["s"], shirt=GOLD, pants="#3e4a5c", skin=SKIN[2], hair="curly",
                   hair_color=HAIR_DARK, arms=(None, ha), holding=(None, lambda x, y: finjan(x, y)))
    body += person(b["x"], ground, b["s"], shirt=BLUE, pants="#4a3f35", skin=SKIN[0], hair="bun",
                   hair_color=HAIR_BROWN, arms=(hb, None), holding=(lambda x, y: finjan(x, y, band=RED), None))
    return svg(body, label="دوستان")


def scene_food():
    """Food & drink: brass tray with hummus, a za'atar man'oushe, a dallah and a finjan."""
    body = backdrop("food")
    # steam
    body += "".join(
        f'<path d="M{x} 70 q-5 -7 0 -14 q5 -7 0 -14" fill="none" stroke="{BRASS}" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>'
        for x in (128, 140)
    )
    # tray
    body += f'<ellipse cx="100" cy="156" rx="82" ry="19" fill="{BRASS_D}"/>'
    body += f'<ellipse cx="100" cy="152" rx="80" ry="17" fill="{GOLD}"/>'
    body += f'<ellipse cx="100" cy="152" rx="68" ry="12.5" fill="none" stroke="{BRASS_L}" stroke-width="2"/>'
    # man'oushe standing behind the bowl
    body += f'<circle cx="62" cy="111" r="28" fill="#d29a4a"/>'
    body += f'<circle cx="62" cy="111" r="23" fill="#e8b86b"/>'
    body += f'<circle cx="62" cy="111" r="19" fill="#8b8f3c"/>'
    for i, (dx, dy) in enumerate([(-9, -8), (3, -12), (10, -3), (-4, 2), (6, 8), (-11, 7), (0, -3), (12, 5), (-6, 12)]):
        col = "#b8bf63" if i % 2 else "#6d7230"
        body += f'<circle cx="{62 + dx}" cy="{111 + dy}" r="1.8" fill="{col}"/>'
    # hummus bowl (blue Lebanese ceramic)
    body += f'<path d="M54 138 Q56 165 82 166 Q108 165 110 138 Z" fill="{BLUE}"/>'
    body += f'<path d="M58 151 Q82 157 106 151" fill="none" stroke="{CREAM}" stroke-width="2.2" stroke-dasharray="1 5" stroke-linecap="round"/>'
    body += f'<ellipse cx="82" cy="138" rx="28" ry="7.5" fill="{BLUE_D}"/>'
    body += f'<ellipse cx="82" cy="138" rx="25" ry="6" fill="#f1dcae"/>'
    body += f'<ellipse cx="82" cy="138" rx="14" ry="3.2" fill="none" stroke="#d8b97f" stroke-width="1.6"/>'
    body += f'<ellipse cx="83" cy="138" rx="7" ry="1.8" fill="{GOLD}"/>'
    for dx, dy, c in [(-12, -1, LEAF), (-6, 2.5, LEAF_D), (9, -2, LEAF), (14, 1.5, RED), (-17, 1.5, RED), (3, 3.2, LEAF)]:
        body += f'<circle cx="{82 + dx}" cy="{138 + dy}" r="1.5" fill="{c}"/>'
    # dallah
    body += f'<path d="M151 128 Q169 120 154 103" fill="none" stroke="{BRASS_D}" stroke-width="4.5" stroke-linecap="round"/>'
    body += f'<path d="M125 127 Q113 121 109 104 L101 95 L113 99 Q118 112 130 118 Z" fill="{BRASS_D}"/>'
    body += f'<path d="M128 150 H152 L148 143 H132 Z" fill="{BRASS_D}"/>'
    body += f'<ellipse cx="140" cy="130" rx="18" ry="15" fill="{BRASS}"/>'
    body += f'<path d="M131 119 Q135 110 130 100 H150 Q145 110 149 119 Z" fill="{BRASS}"/>'
    body += f'<ellipse cx="140" cy="100" rx="10.5" ry="2.8" fill="{BRASS_D}"/>'
    body += f'<path d="M131 100 Q140 80 149 100 Z" fill="{BRASS_L}"/>'
    body += f'<rect x="138.6" y="82" width="2.8" height="6" fill="{BRASS_D}"/>'
    body += f'<circle cx="140" cy="81" r="3" fill="{BRASS_L}"/>'
    body += f'<path d="M131 128 Q133 120 139 117" fill="none" stroke="{BRASS_L}" stroke-width="3" stroke-linecap="round"/>'
    body += f'<rect x="128" y="117" width="24" height="3" rx="1.5" fill="{BRASS_D}" opacity=".6"/>'
    # finjan on the tray
    body += finjan(115, 158, band=GREEN)
    # olives
    for dx, dy in [(162, 154), (169, 150), (166, 158)]:
        body += f'<ellipse cx="{dx}" cy="{dy}" rx="3.6" ry="2.6" fill="{LEAF_D}"/>'
    return svg(body, label="غذا و نوشیدنی")


def scene_produce():
    """Fruits & vegetables: a paper market bag, full, with a tomato and a lemon beside it."""
    body = backdrop("produce")
    # behind the bag: spring onions, carrot, eggplant, herbs, tomato, lemon
    body += f'<rect x="70" y="40" width="5" height="60" rx="2.5" fill="{LEAF}"/>'
    body += f'<rect x="77" y="32" width="5" height="68" rx="2.5" fill="{LEAF_D}"/>'
    body += f'<path d="M72.5 42 Q70 30 64 24" fill="none" stroke="{LEAF}" stroke-width="4" stroke-linecap="round"/>'
    body += f'<path d="M79.5 34 Q81 22 87 15" fill="none" stroke="{LEAF_D}" stroke-width="4" stroke-linecap="round"/>'
    # carrot
    body += f'<path d="M140 46 Q148 40 146 32 M141 47 Q152 46 156 38 M139 45 Q138 36 132 32" fill="none" stroke="{LEAF}" stroke-width="3.4" stroke-linecap="round"/>'
    body += f'<path d="M134 45 Q141 40 146 50 L118 98 L108 94 Z" fill="#ec8a2f"/>'
    body += f'<path d="M126 68 l6 3 M121 79 l5 2.6" stroke="#c96b1c" stroke-width="2" stroke-linecap="round"/>'
    # eggplant
    body += f'<g transform="rotate(-18 94 72)"><ellipse cx="94" cy="76" rx="15" ry="25" fill="{PLUM}"/>'
    body += f'<ellipse cx="89" cy="70" rx="3.5" ry="9" fill="#9a6aa1" opacity=".55"/>'
    body += f'<path d="M83 54 Q94 46 105 54 Q100 60 94 55 Q88 60 83 54 Z" fill="{LEAF_D}"/>'
    body += f'<rect x="92" y="41" width="4" height="10" rx="2" fill="{LEAF_D}"/></g>'
    # parsley bunch
    for cx, cy, r, c in [(112, 80, 9, LEAF_D), (121, 73, 8.5, LEAF), (114, 68, 7.5, LEAF), (125, 84, 8, LEAF_D)]:
        body += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
    # tomato & lemon in the mouth of the bag
    body += f'<circle cx="131" cy="88" r="12" fill="{TOMATO}"/>'
    body += f'<path d="M131 78 l-5 -2 l3 4 l-4 3 l6 -2 l0 0 l6 2 l-4 -3 l3 -4 z" fill="{LEAF_D}"/>'
    body += f'<ellipse cx="126" cy="85" rx="3" ry="2" fill="#fff" opacity=".35"/>'
    body += f'<ellipse cx="78" cy="92" rx="12" ry="9.5" fill="{LEMON}"/>'
    body += f'<circle cx="66.5" cy="92" r="2.4" fill="{LEMON}"/>'
    body += f'<ellipse cx="74" cy="89" rx="3.5" ry="2" fill="#fff" opacity=".4"/>'
    # the bag, with a zigzag paper edge
    zig = "M60 99 " + " ".join(f"L{60 + 4 * i} {99 if i % 2 == 0 else 94}" for i in range(1, 21))
    body += f'<path d="{zig} L142 170 Q100 175 58 170 Z" fill="{KRAFT}"/>'
    body += f'<path d="M116 99 L118 172 Q132 172 142 170 L140 99 Z" fill="{KRAFT_D}" opacity=".45"/>'
    body += f'<rect x="78" y="122" width="34" height="26" rx="5" fill="{CREAM}"/>'
    body += f'<path d="M95 141 Q85 134 90 126 Q98 128 95 141 Z" fill="{LEAF}"/>'
    body += f'<path d="M95 141 Q103 133 100 127 Q93 131 95 141 Z" fill="{GREEN}"/>'
    # loose produce in front
    body += f'<circle cx="153" cy="163" r="11" fill="{TOMATO}"/>'
    body += f'<path d="M153 154 l-4 -2 l2.5 3.4 l-3.4 2.6 l5 -1.6 l5 1.6 l-3.4 -2.6 l2.5 -3.4 z" fill="{LEAF_D}"/>'
    body += f'<ellipse cx="149" cy="160" rx="2.6" ry="1.8" fill="#fff" opacity=".35"/>'
    body += f'<ellipse cx="45" cy="164" rx="11" ry="8.5" fill="{LEMON}"/>'
    body += f'<circle cx="55.5" cy="164" r="2.2" fill="{LEMON}"/>'
    body += f'<path d="M36 152 Q40 144 48 146 Q46 154 36 152 Z" fill="{LEAF}"/>'
    return svg(body, label="میوه و سبزیجات")


def scene_home():
    """Home: a Lebanese stone house — red pyramid roof, the triple arch (qanater), a jasmine."""
    body = backdrop("home")
    body += f'<circle cx="152" cy="50" r="13" fill="{LEMON}" opacity=".9"/>'
    # cypress behind
    body += f'<path d="M34 170 Q22 130 33 96 Q38 82 43 96 Q54 130 42 170 Z" fill="{LEAF_D}"/>'
    body += f'<path d="M38 170 Q34 140 38 104" fill="none" stroke="{GREEN_D}" stroke-width="1.6" opacity=".5"/>'
    # walls
    body += f'<rect x="50" y="94" width="100" height="76" fill="{SAND}"/>'
    for y in (110, 126, 142, 158):
        off = 0 if (y // 16) % 2 else 10
        body += f'<path d="M50 {y} H150" stroke="#e5cfa4" stroke-width="1.2"/>'
        body += "".join(
            f'<path d="M{x} {y} v-16" stroke="#e5cfa4" stroke-width="1.2"/>' for x in range(58 + off, 150, 20)
        )
    # roof
    body += '<clipPath id="roof"><path d="M40 98 L100 52 L160 98 Z"/></clipPath>'
    body += f'<path d="M40 98 L100 52 L160 98 Z" fill="{RED}"/>'
    rows = "".join(
        f'<path d="M30 {y} H170" stroke="#a63a25" stroke-width="1.6"/>' for y in (64, 75, 86)
    )
    cols = "".join(
        f'<path d="M{x} 52 V98" stroke="#a63a25" stroke-width="1" opacity=".6"/>' for x in range(46, 160, 8)
    )
    body += f'<g clip-path="url(#roof)">{rows}{cols}</g>'
    body += f'<rect x="38" y="96" width="124" height="5" rx="2.5" fill="#a63a25"/>'
    # the triple arch: three tall arched windows under one stone frame
    body += f'<path d="M73 136 V112 Q73 104 81 104 H119 Q127 104 127 112 V136 Z" fill="#ead6ad"/>'
    for x in (77, 94, 111):
        body += f'<path d="M{x} 134 V114 a6 6 0 0 1 12 0 V134 Z" fill="{BLUE}"/>'
        body += f'<path d="M{x + 6} 108.5 V134" stroke="{CREAM}" stroke-width="1.3"/>'
    body += f'<rect x="71" y="134" width="58" height="4" rx="2" fill="#d9c08e"/>'
    for x in range(75, 128, 6):
        body += f'<rect x="{x}" y="138" width="2" height="6" fill="#b89b62"/>'
    body += f'<rect x="71" y="143" width="58" height="2.5" rx="1.2" fill="#b89b62"/>'
    # side windows with green shutters
    for x in (56, 132):
        body += f'<rect x="{x}" y="110" width="12" height="18" rx="1.5" fill="{BLUE}"/>'
        body += f'<rect x="{x - 4}" y="110" width="4" height="18" rx="1" fill="{GREEN}"/>'
        body += f'<rect x="{x + 12}" y="110" width="4" height="18" rx="1" fill="{GREEN}"/>'
    # door
    body += f'<path d="M91 170 V156 a9 9 0 0 1 18 0 V170 Z" fill="{GREEN}"/>'
    body += f'<path d="M100 147 V170" stroke="{GREEN_D}" stroke-width="1.2"/>'
    body += f'<circle cx="104" cy="161" r="1.3" fill="{GOLD}"/>'
    body += f'<rect x="87" y="169" width="26" height="3" rx="1.5" fill="#d9c08e"/>'
    # potted plant
    body += f'<path d="M64 170 L62 160 H76 L74 170 Z" fill="{CORAL}"/>'
    for cx, cy in [(65, 154), (72, 152), (69, 147)]:
        body += f'<circle cx="{cx}" cy="{cy}" r="5.5" fill="{LEAF}"/>'
    # jasmine / bougainvillea on the right corner
    body += f'<path d="M157 170 Q163 140 156 104" fill="none" stroke="{LEAF_D}" stroke-width="2.5" stroke-linecap="round"/>'
    for cx, cy, r, c in [(156, 104, 7, LEAF), (162, 114, 6, LEAF_D), (155, 123, 5.5, LEAF), (162, 132, 5, LEAF_D),
                         (155, 100, 2.6, "#d9467f"), (161, 111, 2.4, CREAM), (154, 120, 2.4, "#d9467f"),
                         (164, 129, 2.2, CREAM), (159, 104, 2.2, CREAM), (151, 110, 2.2, "#d9467f")]:
        body += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
    return svg(body, label="خانه")


# ── glyphs (24 grid, duotone, currentColor) ────────────────────────────────

def glyph(paths, fills=""):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        f'<g fill="currentColor" fill-opacity=".18" stroke="none">{fills}</g>{paths}</svg>\n'
    )


GLYPHS = {
    # two parents and a child between them
    "people": glyph(
        '<circle cx="6.5" cy="6" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="12" cy="12" r="2"/>'
        '<path d="M2.5 20v-5.5a4 4 0 0 1 7.2-2.4"/><path d="M21.5 20v-5.5a4 4 0 0 0-7.2-2.4"/>'
        '<path d="M8.5 20v-2.5a3.5 3.5 0 0 1 7 0V20"/>',
        '<circle cx="12" cy="12" r="2"/><path d="M8.5 20v-2.5a3.5 3.5 0 0 1 7 0V20z"/>',
    ),
    # two finjans clinking
    "relations": glyph(
        '<path d="M3 11h7l-1 6.2a2.6 2.6 0 0 1-5 0z" transform="rotate(-12 6.5 14)"/>'
        '<path d="M14 11h7l-1 6.2a2.6 2.6 0 0 1-5 0z" transform="rotate(12 17.5 14)"/>'
        '<path d="M12 3v2.5M8.5 4.5l1.2 2M15.5 4.5l-1.2 2"/>',
        '<path d="M3 11h7l-1 6.2a2.6 2.6 0 0 1-5 0z" transform="rotate(-12 6.5 14)"/>'
        '<path d="M14 11h7l-1 6.2a2.6 2.6 0 0 1-5 0z" transform="rotate(12 17.5 14)"/>',
    ),
    # a dallah
    "food": glyph(
        '<path d="M12 3.2v1.3"/><path d="M9.3 8.5 12 4.6l2.7 3.9z"/>'
        '<path d="M9.6 8.5c.3 1.8-.4 3-.9 3.9h6.6c-.5-.9-1.2-2.1-.9-3.9"/>'
        '<path d="M8 21h8l-.8-2.2a5 5 0 1 0-6.4 0z"/>'
        '<path d="M8.7 13.6C6.5 13 5.4 11 4 9.4"/><path d="M15.6 13c2.6-.6 3.3 2.8 1.2 4.4"/>',
        '<path d="M8 21h8l-.8-2.2a5 5 0 1 0-6.4 0z"/>',
    ),
    # a paper market bag with a leaf and a tomato
    "produce": glyph(
        '<path d="M5 11h14l-1.2 9a1.2 1.2 0 0 1-1.2 1H7.4a1.2 1.2 0 0 1-1.2-1z"/>'
        '<path d="M5 11l1.5-1.2L8 11l1.5-1.2L11 11l1.5-1.2L14 11l1.5-1.2L17 11l1.5-1.2L19 11"/>'
        '<circle cx="15" cy="6.5" r="2.8"/><path d="M8 9.8C7 6.5 8.5 3.8 11 3c.5 2.8-.6 5.3-3 6.8"/>',
        '<circle cx="15" cy="6.5" r="2.8"/><path d="M5 11h14l-1.2 9a1.2 1.2 0 0 1-1.2 1H7.4a1.2 1.2 0 0 1-1.2-1z"/>',
    ),
    # a house with the triple arch
    "home": glyph(
        '<path d="M2.5 11 12 3.5l9.5 7.5"/><path d="M4.5 9.5V21h15V9.5"/>'
        '<path d="M7.5 17v-3.2a1.2 1.2 0 0 1 2.4 0V17M10.8 17v-3.2a1.2 1.2 0 0 1 2.4 0V17M14.1 17v-3.2a1.2 1.2 0 0 1 2.4 0V17"/>'
        '<path d="M6.5 17h11"/>',
        '<path d="M4.5 9.5 12 3.5l7.5 6V21h-15z"/>',
    ),
}

SCENES = {
    "people": scene_people,
    "relations": scene_relations,
    "food": scene_food,
    "produce": scene_produce,
    "home": scene_home,
}


# ── second batch: kitchen, body, health, clothes, colors, animals ───────────

BG.update({
    "kitchen": "#fbe8c8",
    "body": "#e7e1f2",
    "health": "#d8ebf3",
    "clothes": "#f6dfe6",
    "colors": "#fff0cf",
    "animals": "#e0efd8",
})


def dallah_small(cx, by, k):
    """A little brass dallah standing on y=by."""
    return (
        f'<g transform="translate({f(cx)} {f(by)}) scale({k})">'
        f'<path d="M-10 0 H10 L8 -5 H-8 Z" fill="{BRASS_D}"/>'
        f'<ellipse cx="0" cy="-14" rx="13" ry="11" fill="{BRASS}"/>'
        f'<path d="M-6 -22 Q-9 -29 -7 -34 H7 Q9 -29 6 -22 Z" fill="{BRASS}"/>'
        f'<path d="M-7 -34 Q0 -48 7 -34 Z" fill="{BRASS_L}"/>'
        f'<circle cx="0" cy="-48" r="2.4" fill="{BRASS_L}"/>'
        f'<path d="M-11 -12 Q-20 -16 -22 -28 L-27 -33 L-18 -31 Q-15 -22 -9 -19 Z" fill="{BRASS_D}"/>'
        f'<path d="M12 -12 Q22 -14 16 -28" fill="none" stroke="{BRASS_D}" stroke-width="3" stroke-linecap="round"/>'
        f"</g>"
    )


def scene_kitchen():
    Y, YD, GLASS, WALL = "#eeb03a", "#d9962a", "#bfe0ea", "#fdf3da"
    b = backdrop("kitchen")
    # tiled wall
    b += f'<rect x="26" y="50" width="148" height="74" fill="{WALL}"/>'
    b += "".join(f'<path d="M26 {y} H174" stroke="#eedfb8" stroke-width="1"/>' for y in range(62, 124, 12))
    b += "".join(f'<path d="M{x} 50 V124" stroke="#eedfb8" stroke-width="1"/>' for x in range(38, 174, 12))
    # pots on top of the cabinets
    b += f'<rect x="34" y="36" width="30" height="14" rx="3" fill="{BLUE}"/><rect x="31" y="34" width="36" height="4" rx="2" fill="{BLUE_D}"/><rect x="45" y="30" width="8" height="4" rx="2" fill="{BLUE_D}"/>'
    b += f'<rect x="136" y="41" width="28" height="9" rx="3" fill="{BLUE}"/><rect x="164" y="43" width="12" height="3" rx="1.5" fill="{BLUE_D}"/>'
    # hood
    b += f'<rect x="92" y="38" width="16" height="14" fill="#e4ddd0"/><path d="M78 50 H122 L128 68 H72 Z" fill="#f1ece1"/>'
    b += f'<rect x="72" y="66" width="56" height="4" rx="2" fill="#b9b2a4"/>'
    b += "".join(f'<circle cx="{x}" cy="68" r="1.1" fill="{INK}" opacity=".5"/>' for x in (112, 117, 122))
    # upper cabinets
    for x in (26, 130):
        b += f'<rect x="{x}" y="50" width="44" height="36" rx="3" fill="{Y}"/>'
        b += f'<rect x="{x + 5}" y="55" width="34" height="22" rx="2" fill="{GLASS}"/>'
        b += f'<path d="M{x + 10} 75 L{x + 20} 57 H{x + 26} L{x + 16} 75 Z" fill="#fff" opacity=".45"/>'
        b += f'<rect x="{x + 15}" y="80" width="14" height="2.5" rx="1.2" fill="{YD}"/>'
    # utensils on a rail, red mitt
    b += f'<path d="M30 94 H68" stroke="#9a8f80" stroke-width="2" stroke-linecap="round"/>'
    b += f'<path d="M36 94 V112" stroke="#7a6a58" stroke-width="2"/><circle cx="36" cy="115" r="3.6" fill="#7a6a58"/>'
    b += f'<path d="M44 94 V114" stroke="#7a6a58" stroke-width="2"/><rect x="41.5" y="108" width="5" height="9" rx="2" fill="#7a6a58"/>'
    b += f'<rect x="54" y="95" width="11" height="15" rx="4.5" fill="{RED}"/>' + "".join(
        f'<circle cx="{x}" cy="{y}" r="1.2" fill="{CREAM}"/>' for x, y in ((57.5, 100), (61.5, 104), (57.5, 106)))
    # tea towel on the right
    b += f'<path d="M136 94 H168" stroke="#9a8f80" stroke-width="2" stroke-linecap="round"/><rect x="146" y="94" width="14" height="15" rx="2" fill="{LEAF}"/><rect x="146" y="104" width="14" height="2" fill="{CREAM}" opacity=".7"/>'
    # counter + things on it
    b += f'<rect x="22" y="122" width="156" height="6" rx="3" fill="{CORAL}"/>'
    b += dallah_small(100, 122, 0.85)
    b += finjan(170, 122, band=GREEN)
    b += f'<path d="M146 122 V110 Q146 105 152 105 V108" fill="none" stroke="{BLUE_D}" stroke-width="3" stroke-linecap="round"/>'
    # lower cabinets
    b += f'<rect x="26" y="128" width="44" height="38" fill="{Y}"/>'
    for y in (140, 153):
        b += f'<path d="M26 {y} H70" stroke="{YD}" stroke-width="1.6"/>'
    for y in (133, 146, 159):
        b += f'<rect x="41" y="{y}" width="14" height="2.2" rx="1.1" fill="{YD}"/>'
    b += f'<rect x="130" y="128" width="44" height="38" fill="{Y}"/><path d="M152 128 V166" stroke="{YD}" stroke-width="1.6"/>'
    b += f'<rect x="146" y="141" width="2.2" height="11" rx="1.1" fill="{YD}"/><rect x="155.8" y="141" width="2.2" height="11" rx="1.1" fill="{YD}"/>'
    # oven
    b += f'<rect x="74" y="128" width="52" height="38" fill="#9a4a35"/>'
    b += "".join(f'<circle cx="{x}" cy="133" r="1.9" fill="{CREAM}"/>' for x in (85, 95, 105, 115))
    b += f'<rect x="80" y="138" width="40" height="2.4" rx="1.2" fill="{CREAM}"/><rect x="80" y="142" width="40" height="19" rx="3" fill="{GLASS}"/>'
    b += f'<path d="M86 160 L97 143 H103 L92 160 Z" fill="#fff" opacity=".4"/>'
    b += f'<rect x="22" y="166" width="156" height="5" rx="2" fill="#6b4a3a"/>'
    return svg(b, label="آشپزخانه")


def scene_body():
    g = 174
    b = backdrop("body")
    b += heart(100, 44, 0.9, CORAL)
    b += person(50, g, 1.0, shirt=GOLD, pants="#4d7fa8", skin=SKIN[1], hair="short", hair_color=HAIR_DARK,
                arms=(None, (58, g - 120)))
    b += person(101, g, 0.95, shirt=GREEN, dress=True, skin=SKIN[0], hair="long", hair_color=HAIR_BROWN,
                arms=(None, (131, g - 116)))
    b += person(150, g, 0.76, shirt=BLUE, pants="#4a3f35", skin=SKIN[2], hair="curly", hair_color=HAIR_DARK)
    return svg(b, label="بدن و ظاهر")


def _leaf(cx, cy, rx, ry, rot, col):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy + ry})" fill="{col}"/>'


def scene_health():
    g, x, s = 176, 100, 1.1
    COAT = "#fdfdfb"
    b = backdrop("health")
    # plants
    for cx, cy, rx, ry, rot, col in [(48, 132, 11, 36, -18, LEAF), (36, 142, 9, 28, -48, LEAF_D), (64, 142, 8, 28, 14, LEAF_D),
                                     (152, 128, 11, 36, 18, LEAF), (166, 142, 9, 28, 48, LEAF_D), (138, 144, 8, 26, -14, LEAF_D)]:
        b += _leaf(cx, cy, rx, ry, rot, col)
    # medical cross
    b += f'<circle cx="156" cy="48" r="13" fill="{CREAM}"/><rect x="153" y="40" width="6" height="16" rx="1.6" fill="{RED}"/><rect x="148" y="45" width="16" height="6" rx="1.6" fill="{RED}"/>'
    b += heart(46, 58, 0.9, CORAL)
    b += person(x, g, s, shirt=COAT, pants="#2f4a6d", skin=SKIN[0], hair="short", hair_color=HAIR_BROWN, beard=True,
                arms=((x + 10 * s, g - 70 * s), (x - 10 * s, g - 66 * s)))
    b += (
        f'<g transform="translate({x} {g}) scale({s})">'
        f'<path d="M-17 -56 L-19 -33 H19 L17 -56 Z" fill="{COAT}"/>'
        f'<path d="M0 -80 V-33" stroke="#dbe4ea" stroke-width="1.2"/>'
        f'<path d="M-6 -92 L0 -78 L6 -92 Z" fill="#5fb3c4"/>'
        f'<path d="M-9 -92 Q-12 -69 -1 -63 Q10 -69 9 -92" fill="none" stroke="#3b5a78" stroke-width="1.8" stroke-linecap="round"/>'
        f'<circle cx="-1" cy="-61" r="2.7" fill="#9fb4c6" stroke="#3b5a78" stroke-width="1.2"/>'
        f"</g>"
    )
    return svg(b, label="سلامت و دکتر")


def scene_clothes():
    b = backdrop("clothes")
    # rail + stand
    b += f'<path d="M34 170 V58 M166 170 V58" stroke="#7a6a58" stroke-width="3" stroke-linecap="round"/>'
    b += f'<path d="M30 58 H170" stroke="#7a6a58" stroke-width="3.4" stroke-linecap="round"/>'
    b += f'<path d="M24 172 H44 M156 172 H176" stroke="#7a6a58" stroke-width="3" stroke-linecap="round"/>'
    # hangers
    for hx in (62, 100, 140):
        b += f'<path d="M{hx} 58 v-3 q0 -4 3.5 -4" fill="none" stroke="#7a6a58" stroke-width="1.6" stroke-linecap="round"/>'
    # dress
    b += f'<path d="M52 66 Q62 76 72 66 L75 82 L69 90 L78 128 Q62 134 46 128 L55 90 L49 82 Z" fill="{CORAL}"/>'
    b += f'<path d="M55 92 Q62 96 69 92" fill="none" stroke="{TOMATO}" stroke-width="1.6" stroke-linecap="round"/>'
    # jacket
    b += f'<rect x="75" y="72" width="9" height="46" rx="4.5" fill="#a76530"/><rect x="116" y="72" width="9" height="46" rx="4.5" fill="#a76530"/>'
    b += f'<path d="M83 66 Q100 74 117 66 L119 124 H81 Z" fill="#b87838"/>'
    b += f'<path d="M89 66 Q100 80 111 66 L114 70 Q100 86 86 70 Z" fill="{SAND}"/>'
    b += f'<path d="M100 82 V124" stroke="#8c5a28" stroke-width="1.4"/>'
    b += "".join(f'<circle cx="104" cy="{y}" r="2" fill="{BRASS_L}"/>' for y in (92, 104, 116))
    # overalls
    b += f'<path d="M132 64 L136 80 M148 64 L144 80" stroke="{BLUE}" stroke-width="3" stroke-linecap="round"/>'
    b += f'<path d="M132 78 H148 V94 H154 L156 130 H142 L140 106 L138 130 H124 L126 94 H132 Z" fill="{BLUE}"/>'
    b += f'<rect x="135" y="84" width="10" height="8" rx="1.5" fill="{BLUE_D}"/>'
    b += f'<circle cx="133" cy="80" r="1.5" fill="{BRASS_L}"/><circle cx="147" cy="80" r="1.5" fill="{BRASS_L}"/>'
    # on the floor: bag, sneaker, sun hat
    b += f'<path d="M50 148 Q50 136 62 136 Q74 136 74 148" fill="none" stroke="{RED}" stroke-width="3" stroke-linecap="round"/>'
    b += f'<rect x="44" y="146" width="36" height="24" rx="6" fill="{RED}"/><rect x="44" y="154" width="36" height="3" fill="#a52e22"/><circle cx="62" cy="155.5" r="2.4" fill="{BRASS_L}"/>'
    b += f'<path d="M92 170 V158 Q92 152 99 153 L110 157 H120 Q126 158 126 164 V170 Z" fill="{LEAF}"/><rect x="92" y="167" width="34" height="4" rx="2" fill="{CREAM}"/>'
    b += f'<path d="M99 153 L104 160 M106 156 L110 162" stroke="{CREAM}" stroke-width="1.4" stroke-linecap="round"/>'
    b += f'<ellipse cx="152" cy="164" rx="22" ry="5.5" fill="{GOLD}"/><path d="M139 163 Q140 148 152 148 Q164 148 165 163 Z" fill="{BRASS_L}"/><path d="M139 161 Q152 164 165 161" fill="none" stroke="{RED}" stroke-width="3"/>'
    return svg(b, label="لباس و پوشاک")


def _blob(cx, cy, rx, ry, col, drips=()):
    out = (
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{col}"/>'
        f'<ellipse cx="{f(cx - rx * 0.5)}" cy="{f(cy - ry * 0.35)}" rx="{f(rx * 0.5)}" ry="{f(ry * 0.75)}" fill="{col}"/>'
        f'<ellipse cx="{f(cx + rx * 0.45)}" cy="{f(cy + ry * 0.2)}" rx="{f(rx * 0.55)}" ry="{f(ry * 0.8)}" fill="{col}"/>'
    )
    for dx, ln in drips:
        x = cx + dx
        y0 = cy + ry * 0.6
        out += f'<path d="M{f(x - 5)} {f(y0)} Q{f(x - 1.6)} {f(y0 + 5)} {f(x - 2)} {f(y0 + ln)} H{f(x + 2)} Q{f(x + 1.6)} {f(y0 + 5)} {f(x + 5)} {f(y0)} Z" fill="{col}"/>'
        out += f'<circle cx="{f(x)}" cy="{f(y0 + ln)}" r="3.1" fill="{col}"/>'
    return out


def scene_colors():
    b = backdrop("colors", shadow=False)
    b += _blob(64, 60, 25, 14, "#2f9fc8", [(-13, 18), (10, 10)])
    b += _blob(142, 56, 24, 13, "#86b83a", [(-7, 15), (12, 24)])
    b += _blob(146, 124, 24, 14, "#6d3a86", [(-12, 17), (6, 22)])
    # orange speckled patch
    b += '<ellipse cx="54" cy="134" rx="24" ry="13" fill="#f4a21f"/><ellipse cx="46" cy="130" rx="14" ry="10" fill="#f4a21f"/>'
    for i in range(14):
        a = i * 2 * math.pi / 14
        r = 1.2 + 0.14 * (i % 3)
        b += f'<circle cx="{f(54 + 24 * r * math.cos(a))}" cy="{f(134 + 13 * r * math.sin(a))}" r="{1.3 + 0.5 * (i % 2)}" fill="#f4a21f"/>'
    # red splash: soft blob with a few round droplets and one flick
    b += '<ellipse cx="100" cy="100" rx="22" ry="17" fill="#d9342b"/><ellipse cx="92" cy="96" rx="15" ry="14" fill="#d9342b"/><ellipse cx="110" cy="104" rx="16" ry="13" fill="#d9342b"/>'
    b += '<path d="M112 90 Q124 78 132 80 Q128 88 118 96 Z" fill="#d9342b"/><circle cx="133" cy="79" r="3.6" fill="#d9342b"/>'
    for x, y, r in [(70, 108, 3.6), (76, 124, 2.6), (118, 126, 3.2), (96, 126, 2.4), (126, 108, 2.4), (86, 76, 2.6)]:
        b += f'<circle cx="{x}" cy="{y}" r="{r}" fill="#d9342b"/>'
    b += '<ellipse cx="92" cy="93" rx="7" ry="3.4" fill="#fff" opacity=".28"/>'
    return svg(b, label="رنگ‌ها")


def _eye(cx, cy, r=2.5):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{INK}"/><circle cx="{f(cx + r * 0.35)}" cy="{f(cy - r * 0.35)}" r="{f(r * 0.38)}" fill="#fff"/>'


def scene_animals():
    b = backdrop("animals")
    # elephant
    EL, ELD = "#8fa9c2", "#7d98b3"
    e = f'<ellipse cx="0" cy="26" rx="20" ry="16" fill="{EL}"/>'
    e += f'<ellipse cx="-11" cy="42" rx="8" ry="4" fill="{ELD}"/><ellipse cx="11" cy="42" rx="8" ry="4" fill="{ELD}"/>'
    e += f'<circle cx="-20" cy="-2" r="15" fill="{ELD}"/><circle cx="-20" cy="-1" r="9" fill="#eaa9b3"/>'
    e += f'<circle cx="20" cy="-2" r="15" fill="{ELD}"/><circle cx="20" cy="-1" r="9" fill="#eaa9b3"/>'
    e += f'<circle cx="0" cy="0" r="22" fill="{EL}"/>'
    e += f'<path d="M0 6 Q0 27 -9 30" fill="none" stroke="{EL}" stroke-width="10" stroke-linecap="round"/>'
    e += _eye(-8, -5, 2.4) + _eye(8, -5, 2.4)
    e += f'<circle cx="-13" cy="3" r="3" fill="{BLUSH}" opacity=".5"/><circle cx="13" cy="3" r="3" fill="{BLUSH}" opacity=".5"/>'
    b += f'<g transform="translate(44 130) scale(.9)">{e}</g>'
    # giraffe
    GI, SP = "#f0b43c", "#c7842a"
    g = f'<path d="M16 150 Q28 150 26 162" fill="none" stroke="{SP}" stroke-width="2.4" stroke-linecap="round"/><circle cx="26" cy="163" r="3" fill="{SP}"/>'
    g += f'<rect x="-11" y="156" width="6" height="14" rx="3" fill="{GI}"/><rect x="5" y="156" width="6" height="14" rx="3" fill="{GI}"/>'
    g += f'<rect x="-11" y="166" width="6" height="4" rx="2" fill="{SP}"/><rect x="5" y="166" width="6" height="4" rx="2" fill="{SP}"/>'
    g += f'<ellipse cx="0" cy="152" rx="19" ry="14" fill="{GI}"/>'
    g += f'<path d="M-7 150 L-6 94 H6 L9 152 Z" fill="{GI}"/>'
    g += "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{SP}"/>' for x, y, r in
                 [(-1, 108, 2.6), (3, 122, 2.8), (-2, 136, 3), (-10, 150, 3.2), (6, 148, 3.2), (12, 156, 2.4), (-4, 158, 2.4)])
    g += f'<ellipse cx="-13" cy="82" rx="7" ry="3.6" transform="rotate(-20 -13 82)" fill="{GI}"/><ellipse cx="17" cy="82" rx="7" ry="3.6" transform="rotate(20 17 82)" fill="{GI}"/>'
    g += f'<path d="M-3 78 V68 M8 78 V68" stroke="{SP}" stroke-width="2.4" stroke-linecap="round"/><circle cx="-3" cy="67" r="2.8" fill="{SP}"/><circle cx="8" cy="67" r="2.8" fill="{SP}"/>'
    g += f'<ellipse cx="2" cy="86" rx="13" ry="10.5" fill="{GI}"/><ellipse cx="2" cy="92" rx="9" ry="6" fill="#fbe6b0"/>'
    g += f'<circle cx="-1.5" cy="92" r="1.1" fill="{SP}"/><circle cx="5.5" cy="92" r="1.1" fill="{SP}"/>'
    g += _eye(-4, 83, 2.2) + _eye(8, 83, 2.2)
    b += f'<g transform="translate(163 0)">{g}</g>'
    # lion (front)
    ln = ""
    for i in range(12):
        a = i * math.pi / 6
        ln += f'<circle cx="{f(28 * math.cos(a))}" cy="{f(28 * math.sin(a))}" r="11" fill="#d9622b"/>'
    ln += '<circle r="30" fill="#e0762f"/>'
    ln += '<circle cx="-17" cy="-20" r="7" fill="#f2b73f"/><circle cx="17" cy="-20" r="7" fill="#f2b73f"/><circle cx="-17" cy="-20" r="3.5" fill="#e8905a"/><circle cx="17" cy="-20" r="3.5" fill="#e8905a"/>'
    ln += '<circle r="23" fill="#f2b73f"/><ellipse cx="0" cy="8" rx="11" ry="8" fill="#fbe6b0"/>'
    ln += '<path d="M-3.8 1.5 H3.8 L0 5.8 Z" fill="#6b3a22"/><path d="M0 5.8 V8.5 M0 8.5 Q-3 11.5 -6 9.5 M0 8.5 Q3 11.5 6 9.5" fill="none" stroke="#6b3a22" stroke-width="1.4" stroke-linecap="round"/>'
    ln += _eye(-9, -5, 2.6) + _eye(9, -5, 2.6)
    ln += f'<circle cx="-14" cy="3" r="3" fill="{BLUSH}" opacity=".5"/><circle cx="14" cy="3" r="3" fill="{BLUSH}" opacity=".5"/>'
    ln += '<ellipse cx="-12" cy="40" rx="8" ry="4.2" fill="#f2b73f"/><ellipse cx="12" cy="40" rx="8" ry="4.2" fill="#f2b73f"/>'
    b += f'<g transform="translate(106 128) scale(.95)">{ln}</g>'
    return svg(b, label="حیوانات")


SCENES.update({
    "kitchen": scene_kitchen,
    "body": scene_body,
    "health": scene_health,
    "clothes": scene_clothes,
    "colors": scene_colors,
    "animals": scene_animals,
})


PHRASE_SCENES = {}  # phrase categories (slugs like «health» clash with topics, so they get their own folder)

# More scenes live in scripts/topic-art/*.py; they run in this file's namespace and add to SCENES / PHRASE_SCENES.
EXTRA = os.path.join(os.path.dirname(__file__), "topic-art")
for name in sorted(os.listdir(EXTRA)) if os.path.isdir(EXTRA) else []:
    if name.endswith(".py"):
        exec(compile(open(os.path.join(EXTRA, name), encoding="utf-8").read(), name, "exec"), globals())


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def main():
    global BARE
    for folder, scenes in (("topics", SCENES), ("phrases", PHRASE_SCENES)):
        root = os.path.join(ROOT, "..", folder)
        for slug, make in scenes.items():
            BARE = False
            write(os.path.join(root, f"{slug}.svg"), make())
            BARE = True
            write(os.path.join(root, "tile", f"{slug}.svg"), make())
            BARE = False
            if folder == "topics" and slug in GLYPHS:
                write(os.path.join(root, "icons", f"{slug}.svg"), GLYPHS[slug])
    print("wrote", len(SCENES), "topic scenes and", len(PHRASE_SCENES), "phrase scenes")


if __name__ == "__main__":
    main()
