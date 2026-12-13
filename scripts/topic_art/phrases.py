# Phrase-category scenes (عبارت‌ها و اصطلاحات). Imports its helpers and palette from topic_art.base.
# These show at 48px, so each scene keeps to one or two bold subjects.
# Before the split into modules this file defined its own flat-triangle cedar(), but topics.py (loaded later into the
# same namespace) redefined cedar() and that is the one the road/proverb scenes were rendered with; keep it.
from topic_art.topics import cedar
from topic_art.base import (
    BG,
    BLUE,
    BLUE_D,
    BLUSH,
    BRASS,
    BRASS_D,
    BRASS_L,
    CORAL,
    CREAM,
    GOLD,
    GREEN,
    HAIR_BROWN,
    HAIR_DARK,
    INK,
    LEAF,
    LEAF_D,
    LEMON,
    PHRASE_SCENES,
    RED,
    SAND,
    SKIN,
    backdrop,
    dallah_small,
    f,
    finjan,
    heart,
    math,
    meet,
    person,
    svg,
)


BG.update({
    "ph-greet": "#fbe3da", "ph-meet": "#dcefe4", "ph-polite": "#f7ebcc", "ph-wish": "#e3e6f5",
    "ph-occasion": "#f6dfe6", "ph-table": "#f7ebcc", "ph-shop": "#fbe8c8", "ph-road": "#e5f0d6",
    "ph-plans": "#dcebf0", "ph-phone": "#e7e1f2", "ph-ask": "#dcebf0", "ph-agree": "#e5f0d6",
    "ph-react": "#fff0cf", "ph-feel": "#fbe3da", "ph-praise": "#f7ebcc", "ph-love": "#fbe3da",
    "ph-complain": "#dcebf0", "ph-health": "#d8ebf3", "ph-work": "#efe6d6", "ph-daily": "#fff0cf",
    "ph-fun": "#e5f0d6", "ph-proverb": "#f1e6d4",
})

FACE = "#f6c445"
MOUTH = "#7a3a22"
PINK = "#e9849a"


def bubble(x, y, w, h, col, tail=1):
    """A rounded speech bubble; tail=1 points down-left, -1 down-right."""
    tx = x + w * (0.3 if tail == 1 else 0.7)
    return (
        f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(min(h / 2, 18))}" fill="{col}"/>'
        f'<path d="M{f(tx - 6)} {f(y + h - 2)} L{f(tx - 10 * tail)} {f(y + h + 12)} L{f(tx + 6)} {f(y + h - 2)} Z" fill="{col}"/>'
    )


def star(cx, cy, R, r, col, n=5):
    pts = []
    for i in range(n * 2):
        a = -math.pi / 2 + i * math.pi / n
        d = R if i % 2 == 0 else r
        pts.append(f"{f(cx + d * math.cos(a))} {f(cy + d * math.sin(a))}")
    return f'<path d="M{" L".join(pts)} Z" fill="{col}" stroke="{col}" stroke-width="{f(R * 0.18)}" stroke-linejoin="round"/>'


def sparkle(cx, cy, s, col):
    return (f'<path transform="translate({f(cx)} {f(cy)}) scale({s})" '
            f'd="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z" fill="{col}"/>')


def dots3(cx, cy, col):
    return "".join(f'<circle cx="{cx + dx}" cy="{cy}" r="2.6" fill="{col}"/>' for dx in (-8, 0, 8))


def drop(cx, cy, s, col):
    return f'<path transform="translate({f(cx)} {f(cy)}) scale({s})" d="M0 -8 Q6 0 6 3.5 A6 6 0 0 1 -6 3.5 Q-6 0 0 -8 Z" fill="{col}"/>'


def blush(cx, cy, r=5):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{BLUSH}" opacity=".45"/>'


# ── scenes ────────────────────────────────────────────────────────────────

def ph_greet():
    g = 174
    b = backdrop("ph-greet")
    b += bubble(74, 26, 52, 28, CREAM) + heart(100, 41, 0.95, CORAL)
    b += person(58, g, 0.95, shirt=CORAL, pants="#3e4a5c", skin=SKIN[1], hair="short", hair_color=HAIR_DARK,
                arms=((58 - 28, g - 116), None))
    b += person(142, g, 0.95, shirt=GREEN, dress=True, skin=SKIN[0], hair="long", hair_color=HAIR_BROWN,
                arms=(None, (142 + 28, g - 116)))
    return svg(b, label="سلام و احوال‌پرسی")


def ph_meet():
    g, s = 174, 0.95
    a, c = 64, 136
    sa = (a + 15 * s, g - 88 * s)
    sc = (c - 15 * s, g - 88 * s)
    hand = meet(sa, 36 * s, sc, 36 * s)
    b = backdrop("ph-meet")
    b += bubble(78, 26, 44, 24, GREEN) + dots3(100, 38, CREAM)
    b += person(a, g, s, shirt=BLUE, pants="#4a3f35", skin=SKIN[0], hair="bun", hair_color=HAIR_BROWN, arms=(None, hand))
    b += person(c, g, s, shirt=GOLD, pants="#3e4a5c", skin=SKIN[2], hair="curly", hair_color=HAIR_DARK, arms=(hand, None))
    b += f'<rect x="{a - 13}" y="{g - 80}" width="11" height="8" rx="1.5" fill="{CREAM}"/><rect x="{a - 11}" y="{g - 77}" width="7" height="1.6" fill="{RED}"/>'
    b += sparkle(hand[0], hand[1] - 16, 0.6, GOLD)
    return svg(b, label="آشنایی و معرفی")


def ph_polite():
    g, x, s = 174, 84, 1.0
    cup = (136, 104)
    b = backdrop("ph-polite")
    b += "".join(
        f'<path d="M{cx} 88 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="{BRASS}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'
        for cx in (133, 141)
    )
    b += heart(156, 50, 0.9, CORAL) + sparkle(46, 54, 0.6, GOLD)
    b += person(x, g, s, shirt=GREEN, pants="#4a3f35", skin=SKIN[1], hair="short", hair_color=HAIR_DARK, beard=True,
                arms=(None, cup), holding=(None, lambda hx, hy: f'<g transform="translate({hx} {hy - 4}) scale(1.6) translate({-hx} {-hy})">{finjan(hx, hy, band=RED)}</g>'))
    return svg(b, label="تعارف و ادب")


def ph_wish():
    b = backdrop("ph-wish", shadow=False)
    # crescent
    b += f'<path d="M62 36 A24 24 0 1 0 86 74 A19 19 0 1 1 62 36 Z" fill="{LEMON}"/>'
    b += star(110, 96, 44, 19, GOLD) + star(110, 96, 30, 13, LEMON)
    b += f'<circle cx="101" cy="94" r="2.6" fill="{INK}"/><circle cx="119" cy="94" r="2.6" fill="{INK}"/>'
    b += f'<path d="M104 103 Q110 108 116 103" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
    b += blush(96, 101, 3.4) + blush(124, 101, 3.4)
    # cloud under the star
    b += "".join(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#fff"/>' for cx, cy, r in [(72, 150, 16), (94, 142, 20), (120, 146, 17), (142, 152, 13)])
    b += f'<rect x="58" y="148" width="96" height="16" rx="8" fill="#fff"/>'
    b += sparkle(156, 52, 0.8, LEMON) + sparkle(44, 112, 0.55, LEMON) + sparkle(166, 116, 0.5, GOLD)
    return svg(b, label="دعا و آرزو")


def ph_occasion():
    b = backdrop("ph-occasion")
    # balloon
    b += f'<path d="M150 80 Q144 110 132 124" fill="none" stroke="#9a8f80" stroke-width="1.6"/>'
    b += f'<ellipse cx="152" cy="60" rx="15" ry="19" fill="{BLUE}"/><path d="M149 78 L155 78 L152 83 Z" fill="{BLUE}"/>'
    b += f'<ellipse cx="146" cy="54" rx="4" ry="6" fill="#fff" opacity=".35"/>'
    # gift
    b += f'<rect x="60" y="104" width="80" height="64" rx="5" fill="{CORAL}"/>'
    b += f'<rect x="54" y="90" width="92" height="20" rx="5" fill="{RED}"/>'
    b += f'<rect x="93" y="90" width="14" height="78" fill="{GOLD}"/>'
    b += f'<ellipse cx="88" cy="82" rx="14" ry="8" transform="rotate(-25 88 82)" fill="{GOLD}"/>'
    b += f'<ellipse cx="112" cy="82" rx="14" ry="8" transform="rotate(25 112 82)" fill="{GOLD}"/>'
    b += f'<circle cx="100" cy="87" r="6" fill="{BRASS}"/>'
    # confetti
    for x, y, r, c in [(48, 60, 20, GREEN), (70, 44, -30, GOLD), (118, 40, 40, CORAL), (40, 86, -15, BLUE), (162, 100, 30, GREEN)]:
        b += f'<rect x="{x - 4}" y="{y - 2}" width="8" height="4" rx="2" transform="rotate({r} {x} {y})" fill="{c}"/>'
    b += "".join(f'<circle cx="{x}" cy="{y}" r="2.6" fill="{c}"/>' for x, y, c in [(94, 50, RED), (58, 72, LEMON), (170, 80, CORAL)])
    return svg(b, label="تبریک و تسلیت")


def ph_table():
    b = backdrop("ph-table")
    b += f'<rect x="93" y="140" width="14" height="30" fill="#9c6a3a"/><ellipse cx="100" cy="170" rx="22" ry="4" fill="#9c6a3a"/>'
    b += f'<ellipse cx="100" cy="134" rx="78" ry="20" fill="#9c6a3a"/><ellipse cx="100" cy="130" rx="78" ry="19" fill="#c58a4a"/>'
    b += f'<ellipse cx="100" cy="129" rx="68" ry="15" fill="{CREAM}"/>'
    # man'oushe standing behind
    b += f'<circle cx="96" cy="104" r="21" fill="#d29a4a"/><circle cx="96" cy="104" r="17" fill="#e8b86b"/><circle cx="96" cy="104" r="14" fill="#8b8f3c"/>'
    b += "".join(f'<circle cx="{96 + dx}" cy="{104 + dy}" r="1.5" fill="#b8bf63"/>' for dx, dy in [(-6, -5), (4, -8), (7, 2), (-3, 4), (-8, 6)])
    b += dallah_small(140, 128, 0.62)
    # hummus bowl
    b += f'<path d="M54 124 Q56 140 70 141 Q84 140 86 124 Z" fill="{BLUE}"/><ellipse cx="70" cy="124" rx="16" ry="4.5" fill="{BLUE_D}"/><ellipse cx="70" cy="124" rx="14" ry="3.5" fill="#f1dcae"/>'
    b += f'<ellipse cx="71" cy="124" rx="4" ry="1.2" fill="{GOLD}"/><circle cx="64" cy="124" r="1.1" fill="{LEAF}"/><circle cx="77" cy="125" r="1.1" fill="{RED}"/>'
    # olives plate + cups
    b += f'<ellipse cx="108" cy="138" rx="15" ry="4.5" fill="#fff"/>' + "".join(
        f'<ellipse cx="{x}" cy="{y}" rx="3" ry="2.2" fill="{LEAF_D}"/>' for x, y in [(103, 136), (109, 137.5), (114, 136)])
    b += finjan(160, 134, band=GREEN) + finjan(44, 134, band=RED)
    return svg(b, label="سر سفره و مهمانی")


def ph_shop():
    b = backdrop("ph-shop")
    b += f'<path d="M78 82 Q78 54 100 54 Q122 54 122 82" fill="none" stroke="{RED}" stroke-width="5" stroke-linecap="round"/>'
    b += f'<path d="M62 78 H138 L146 168 H54 Z" fill="{CORAL}"/>'
    b += f'<path d="M62 78 H138 L139 90 H61 Z" fill="{RED}" opacity=".35"/>'
    b += heart(100, 124, 1.8, CREAM)
    # price tag
    b += (f'<g transform="rotate(24 148 84)"><path d="M132 72 H160 Q164 72 164 76 V96 Q164 100 160 100 H132 L122 86 Z" fill="{GOLD}"/>'
          f'<circle cx="131" cy="86" r="3.2" fill="{CREAM}"/><rect x="140" y="80" width="16" height="3" rx="1.5" fill="{CREAM}"/><rect x="140" y="88" width="11" height="3" rx="1.5" fill="{CREAM}"/></g>')
    b += f'<path d="M128 72 Q124 60 132 54" fill="none" stroke="#9a8f80" stroke-width="1.4"/>'
    # coins
    for i in range(3):
        b += f'<ellipse cx="44" cy="{166 - i * 6}" rx="13" ry="4.5" fill="{BRASS_D}"/><ellipse cx="44" cy="{164 - i * 6}" rx="13" ry="4.5" fill="{BRASS_L}"/>'
    b += f'<circle cx="164" cy="160" r="11" fill="{BRASS_L}"/><circle cx="164" cy="160" r="7.5" fill="none" stroke="{BRASS}" stroke-width="1.6"/>'
    return svg(b, label="خرید و چانه‌زنی")


def ph_road():
    b = backdrop("ph-road")
    road = "M58 170 Q66 128 104 120 Q148 110 136 74"
    b += f'<path d="{road}" fill="none" stroke="#7d7a76" stroke-width="24" stroke-linecap="round"/>'
    b += f'<path d="{road}" fill="none" stroke="{CREAM}" stroke-width="2.6" stroke-dasharray="7 8" stroke-linecap="round"/>'
    b += cedar(50, 120, 1.15)
    b += f'<path d="M150 158 L150 140 Q150 134 156 134 H164 Q170 134 170 140 V158 Z" fill="{SAND}"/><path d="M146 136 L160 124 L174 136 Z" fill="{RED}"/>'
    # pin
    b += f'<path d="M138 70 Q120 52 120 38 A18 18 0 0 1 156 38 Q156 52 138 70 Z" fill="{RED}"/><circle cx="138" cy="38" r="7" fill="{CREAM}"/>'
    b += f'<ellipse cx="138" cy="74" rx="8" ry="2.6" fill="{INK}" opacity=".15"/>'
    return svg(b, label="آدرس و رفت‌وآمد")


def ph_plans():
    b = backdrop("ph-plans", shadow=False)
    b += f'<rect x="42" y="46" width="100" height="104" rx="12" fill="#fff"/>'
    b += f'<path d="M42 58 Q42 46 54 46 H130 Q142 46 142 58 V72 H42 Z" fill="{RED}"/>'
    b += f'<rect x="62" y="38" width="6" height="16" rx="3" fill="{INK}"/><rect x="116" y="38" width="6" height="16" rx="3" fill="{INK}"/>'
    for r in range(3):
        for c in range(4):
            x, y = 52 + c * 22, 82 + r * 20
            b += f'<rect x="{x}" y="{y}" width="14" height="12" rx="3" fill="#ecdfc8"/>'
    b += f'<circle cx="81" cy="108" r="12" fill="none" stroke="{GREEN}" stroke-width="3"/>' + heart(81, 108, 0.62, CORAL)
    # clock
    b += f'<circle cx="146" cy="142" r="27" fill="{GREEN}"/><circle cx="146" cy="142" r="21" fill="{CREAM}"/>'
    b += f'<path d="M146 142 V128 M146 142 L156 148" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><circle cx="146" cy="142" r="2.6" fill="{RED}"/>'
    return svg(b, label="قرار و برنامه")


def ph_phone():
    b = backdrop("ph-phone", shadow=False)
    b += f'<rect x="70" y="40" width="62" height="122" rx="13" fill="#2f3440"/><rect x="75" y="50" width="52" height="102" rx="7" fill="#dcebf0"/>'
    b += f'<rect x="93" y="44" width="16" height="3" rx="1.5" fill="#5a6070"/>'
    b += f'<rect x="81" y="60" width="30" height="10" rx="5" fill="#fff"/><rect x="91" y="76" width="30" height="10" rx="5" fill="{LEAF}"/><rect x="81" y="92" width="22" height="10" rx="5" fill="#fff"/>'
    b += bubble(28, 64, 56, 30, GREEN, tail=-1) + dots3(56, 79, CREAM)
    b += bubble(114, 104, 56, 30, CORAL) + heart(142, 120, 0.95, CREAM)
    return svg(b, label="تلفن و پیام")


def ph_ask():
    b = backdrop("ph-ask", shadow=False)
    b += bubble(50, 44, 100, 86, BLUE)
    b += f'<path d="M86 76 Q86 62 100 62 Q114 62 114 76 Q114 86 104 90 Q100 92 100 102" fill="none" stroke="{CREAM}" stroke-width="10" stroke-linecap="round"/>'
    b += f'<circle cx="100" cy="116" r="6" fill="{CREAM}"/>'
    b += f'<circle cx="150" cy="150" r="8" fill="{GOLD}"/><circle cx="166" cy="164" r="5" fill="{GOLD}"/>'
    return svg(b, label="سؤال و درخواست")


def ph_agree():
    b = backdrop("ph-agree", shadow=False)
    b += f'<circle cx="74" cy="90" r="34" fill="{GREEN}"/>'
    b += f'<path d="M58 91 L70 103 L92 78" fill="none" stroke="{CREAM}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'
    b += f'<circle cx="134" cy="124" r="27" fill="{CORAL}"/>'
    b += f'<path d="M124 114 L144 134 M144 114 L124 134" stroke="{CREAM}" stroke-width="7" stroke-linecap="round"/>'
    b += sparkle(144, 62, 0.8, GOLD) + sparkle(54, 146, 0.55, GOLD)
    return svg(b, label="موافقت و مخالفت")


def ph_react():
    b = backdrop("ph-react", shadow=False)
    b += "".join(
        f'<path d="M{f(100 + 58 * math.sin(t))} {f(100 - 58 * math.cos(t))} L{f(100 + 72 * math.sin(t))} {f(100 - 72 * math.cos(t))}" stroke="{CORAL}" stroke-width="5" stroke-linecap="round"/>'
        for t in (-0.9, -0.45, 0, 0.45, 0.9)
    )
    b += f'<circle cx="100" cy="108" r="50" fill="{FACE}"/>'
    b += f'<path d="M72 80 Q81 72 90 79 M110 79 Q119 72 128 80" fill="none" stroke="{MOUTH}" stroke-width="3.4" stroke-linecap="round"/>'
    b += f'<ellipse cx="82" cy="96" rx="5.5" ry="8" fill="{INK}"/><ellipse cx="118" cy="96" rx="5.5" ry="8" fill="{INK}"/>'
    b += f'<circle cx="84" cy="93" r="1.8" fill="#fff"/><circle cx="120" cy="93" r="1.8" fill="#fff"/>'
    b += f'<ellipse cx="100" cy="128" rx="10" ry="13" fill="{MOUTH}"/>'
    b += blush(70, 114, 6) + blush(130, 114, 6)
    return svg(b, label="واکنش و تعجب")


def ph_feel():
    b = backdrop("ph-feel", shadow=False)
    # happy
    b += f'<circle cx="74" cy="86" r="36" fill="{FACE}"/>'
    b += f'<path d="M58 80 Q64 73 70 80 M80 80 Q86 73 92 80" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>'
    b += f'<path d="M60 94 Q74 110 88 94 Z" fill="{MOUTH}"/>' + blush(54, 92, 5) + blush(94, 92, 5)
    # sad
    b += f'<circle cx="132" cy="124" r="31" fill="#8fb8de"/>'
    b += f'<path d="M115 113 L125 108 M149 113 L139 108" stroke="#2c4a6a" stroke-width="3" stroke-linecap="round"/>'
    b += f'<circle cx="122" cy="121" r="3" fill="{INK}"/><circle cx="142" cy="121" r="3" fill="{INK}"/>'
    b += f'<path d="M122 140 Q132 131 142 140" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    b += drop(118, 132, 0.8, "#fff")
    return svg(b, label="احساسات و حال")


def ph_praise():
    b = backdrop("ph-praise", shadow=False)
    b += f'<path d="M84 112 L70 168 L84 160 L92 172 L104 118 Z" fill="{RED}"/><path d="M116 112 L130 168 L116 160 L108 172 L96 118 Z" fill="{BLUE}"/>'
    for i in range(14):
        a = i * 2 * math.pi / 14
        b += f'<circle cx="{f(100 + 38 * math.cos(a))}" cy="{f(88 + 38 * math.sin(a))}" r="9" fill="{GOLD}"/>'
    b += f'<circle cx="100" cy="88" r="38" fill="{GOLD}"/><circle cx="100" cy="88" r="29" fill="{LEMON}"/>'
    b += star(100, 89, 17, 7.5, CREAM)
    b += sparkle(44, 52, 0.8, GOLD) + sparkle(160, 46, 0.6, CORAL) + sparkle(160, 140, 0.55, GOLD)
    return svg(b, label="تعریف و تحسین")


def ph_love():
    b = backdrop("ph-love", shadow=False)
    b += heart(100, 112, 5.6, CORAL)
    b += f'<ellipse cx="74" cy="84" rx="9" ry="6" transform="rotate(-35 74 84)" fill="#fff" opacity=".35"/>'
    b += heart(154, 54, 1.6, RED) + heart(46, 58, 1.2, GOLD) + heart(160, 150, 1.0, PINK)
    b += sparkle(40, 140, 0.6, PINK)
    return svg(b, label="محبت و قربان‌صدقه")


def ph_complain():
    b = backdrop("ph-complain", shadow=False)
    b += f'<circle cx="146" cy="64" r="20" fill="{LEMON}"/>'
    b += "".join(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#9fb4c6"/>' for cx, cy, r in [(74, 94, 22), (102, 80, 30), (132, 96, 22)])
    b += f'<rect x="52" y="92" width="102" height="28" rx="14" fill="#9fb4c6"/>'
    b += f'<circle cx="92" cy="98" r="2.8" fill="{INK}"/><circle cx="114" cy="98" r="2.8" fill="{INK}"/>'
    b += f'<path d="M96 110 Q103 104 110 110" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'
    b += blush(84, 105, 4) + blush(122, 105, 4)
    b += drop(72, 142, 1.1, BLUE) + drop(100, 152, 1.1, BLUE) + drop(128, 140, 1.1, BLUE)
    b += heart(156, 150, 1.1, CORAL)
    return svg(b, label="گله و دلداری")


def ph_health():
    b = backdrop("ph-health", shadow=False)
    for rot in (35, -35):
        b += (f'<g transform="rotate({rot} 100 100)"><rect x="52" y="86" width="96" height="28" rx="14" fill="#f0c7a0"/>'
              f'<rect x="86" y="88" width="28" height="24" rx="4" fill="#e2a97a"/>'
              + "".join(f'<circle cx="{x}" cy="{y}" r="1.4" fill="#c98d5f"/>' for x, y in [(92, 95), (100, 95), (108, 95), (92, 105), (100, 105), (108, 105)])
              + "</g>")
    b += (f'<g transform="rotate(-30 150 150)"><rect x="132" y="142" width="36" height="16" rx="8" fill="{CREAM}"/>'
          f'<path d="M140 142 H150 V158 H140 A8 8 0 0 1 140 142 Z" fill="{RED}"/></g>')
    b += heart(50, 52, 1.2, CORAL)
    return svg(b, label="سلامتی و درد")


def ph_work():
    b = backdrop("ph-work")
    b += f'<path d="M104 80 V68 Q104 62 110 62 H130 Q136 62 136 68 V80" fill="none" stroke="#7a4a2a" stroke-width="5"/>'
    b += f'<rect x="76" y="78" width="88" height="60" rx="9" fill="#b87838"/><rect x="76" y="100" width="88" height="5" fill="#8c5a28"/>'
    b += f'<rect x="113" y="96" width="14" height="13" rx="2" fill="{BRASS_L}"/>'
    # books
    b += f'<rect x="38" y="150" width="62" height="18" rx="3" fill="{GREEN}"/><rect x="42" y="153" width="54" height="4" fill="{CREAM}" opacity=".7"/>'
    b += f'<rect x="44" y="134" width="52" height="16" rx="3" fill="{BLUE}"/><rect x="48" y="137" width="44" height="3.6" fill="{CREAM}" opacity=".7"/>'
    b += f'<rect x="40" y="118" width="48" height="16" rx="3" fill="{CORAL}"/><rect x="44" y="121" width="40" height="3.6" fill="{CREAM}" opacity=".7"/>'
    # pencil
    b += (f'<g transform="rotate(-38 148 154)"><rect x="118" y="148" width="50" height="11" rx="2" fill="{LEMON}"/>'
          f'<rect x="118" y="148" width="8" height="11" rx="2" fill="{PINK}"/><path d="M168 148 L180 153.5 L168 159 Z" fill="#e8c9a0"/>'
          f'<path d="M176 151.6 L180 153.5 L176 155.4 Z" fill="{INK}"/></g>')
    return svg(b, label="کار و درس")


def ph_daily():
    b = backdrop("ph-daily")
    b += f'<circle cx="152" cy="52" r="15" fill="{LEMON}"/>'
    b += "".join(f'<path d="M{f(152 + 20 * math.cos(a))} {f(52 + 20 * math.sin(a))} L{f(152 + 26 * math.cos(a))} {f(52 + 26 * math.sin(a))}" stroke="{LEMON}" stroke-width="3" stroke-linecap="round"/>'
                 for a in [i * math.pi / 4 for i in range(8)])
    # alarm clock
    b += f'<path d="M58 160 L52 170 M106 160 L112 170" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    b += f'<circle cx="62" cy="88" r="11" fill="{RED}"/><circle cx="102" cy="88" r="11" fill="{RED}"/>'
    b += f'<circle cx="82" cy="126" r="38" fill="{RED}"/><circle cx="82" cy="126" r="30" fill="{CREAM}"/>'
    b += f'<path d="M82 126 V106 M82 126 L96 134" stroke="{INK}" stroke-width="3.4" stroke-linecap="round"/><circle cx="82" cy="126" r="3" fill="{RED}"/>'
    b += f'<rect x="78" y="82" width="8" height="8" rx="2" fill="{INK}"/>'
    # coffee
    b += "".join(f'<path d="M{x} 112 q-5 -7 0 -14 q5 -7 0 -14" fill="none" stroke="{BRASS}" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>' for x in (138, 150))
    b += f'<g transform="translate(144 150) scale(2.8)">{finjan(0, 5, band=GREEN)}</g>'
    return svg(b, label="جمله‌های روزمره")


def ph_fun():
    b = backdrop("ph-fun", shadow=False)
    b += f'<circle cx="100" cy="104" r="52" fill="{FACE}"/>'
    b += f'<path d="M70 92 Q79 82 88 92 M112 92 Q121 82 130 92" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    b += f'<path d="M70 108 H130 Q128 144 100 146 Q72 144 70 108 Z" fill="{MOUTH}"/>'
    b += f'<rect x="76" y="108" width="48" height="8" rx="3" fill="#fff"/><ellipse cx="100" cy="136" rx="14" ry="7" fill="{CORAL}"/>'
    b += drop(50, 96, 1.2, "#7cc0e8") + drop(150, 96, 1.2, "#7cc0e8")
    for x, y, r, c in [(42, 50, 20, GREEN), (158, 44, -30, CORAL), (164, 160, 40, BLUE), (36, 150, -20, GOLD)]:
        b += f'<rect x="{x - 5}" y="{y - 2.5}" width="10" height="5" rx="2.5" transform="rotate({r} {x} {y})" fill="{c}"/>'
    return svg(b, label="شوخی و خودمانی")


def ph_proverb():
    b = backdrop("ph-proverb")
    b += f'<path d="M100 160 Q72 148 32 154 V86 Q72 80 100 92 Q128 80 168 86 V154 Q128 148 100 160 Z" fill="#8c5a28"/>'
    b += f'<path d="M100 152 Q74 140 38 146 V80 Q74 74 100 86 Z" fill="{CREAM}"/>'
    b += f'<path d="M100 152 Q126 140 162 146 V80 Q126 74 100 86 Z" fill="#f6ecd8"/>'
    for i in range(5):
        y = 96 + i * 10
        b += f'<path d="M48 {y} Q72 {y - 4} 92 {y + 3}" fill="none" stroke="#e0cfa8" stroke-width="2.4" stroke-linecap="round"/>'
    b += cedar(132, 132, 1.0)
    b += f'<path d="M100 150 V176 L106 170 L112 176 V146" fill="{RED}"/>'
    # quill
    b += f'<path d="M150 30 Q176 40 160 74 L150 86 Q144 56 150 30 Z" fill="{CORAL}"/><path d="M150 86 L160 44" stroke="#a63a25" stroke-width="1.6" stroke-linecap="round"/>'
    return svg(b, label="ضرب‌المثل‌ها")


PHRASE_SCENES.update({
    "greet": ph_greet, "meet": ph_meet, "polite": ph_polite, "wish": ph_wish, "occasion": ph_occasion,
    "table": ph_table, "shop": ph_shop, "road": ph_road, "plans": ph_plans, "phone": ph_phone,
    "ask": ph_ask, "agree": ph_agree, "react": ph_react, "feel": ph_feel, "praise": ph_praise,
    "love": ph_love, "complain": ph_complain, "health": ph_health, "work": ph_work, "daily": ph_daily,
    "fun": ph_fun, "proverb": ph_proverb,
})
