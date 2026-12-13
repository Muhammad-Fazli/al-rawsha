# Third batch of topic scenes (imports its helpers and palette from topic_art.base).
# One or two bold subjects per scene: they are mostly seen at 48–56px.
from topic_art.base import (
    BG,
    BLUE,
    BLUE_D,
    BRASS,
    BRASS_D,
    BRASS_L,
    CORAL,
    CREAM,
    GOLD,
    GREEN,
    GREEN_D,
    HAIR_AUBURN,
    HAIR_DARK,
    INK,
    LEAF,
    LEMON,
    RED,
    SAND,
    SCENES,
    SKIN,
    backdrop,
    f,
    heart,
    math,
    person,
    svg,
)


BG.update({
    "numbers": "#fbe8c8", "time": "#f7ebcc", "nature": "#dcebf0", "city": "#dcebf0", "travel": "#e3eef5",
    "shopping": "#fbe3da", "work": "#efe6d6", "study": "#e5f0d6", "media": "#e7e1f2", "papers": "#f3e8d6",
    "feelings": "#fbe3da", "describe": "#f7ebcc", "leisure": "#e0efd8", "faith": "#efe6d6", "actions": "#dcefe4",
    "pronouns": "#e7e1f2", "function": "#fff0cf",
})
WOOD, WOOD_D = "#b5733a", "#8a5a34"
SKY = "#5aa3c7"


def cedar(cx, by, k=1.0):
    """Cedar of Lebanon: flat stacked tiers on a short trunk, standing on y=by."""
    tiers = [(0, -20, 26, 4.6, GREEN_D), (-2, -30, 21, 4.2, GREEN), (2, -39, 16, 3.8, GREEN_D), (0, -47, 10, 3.4, GREEN)]
    out = f'<rect x="-2.6" y="-48" width="5.2" height="48" rx="1.5" fill="{WOOD_D}"/>'
    out += "".join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>' for x, y, rx, ry, c in tiers)
    return f'<g transform="translate({f(cx)} {f(by)}) scale({k})">{out}</g>'


def scene_numbers():
    b = backdrop("numbers")
    b += f'<rect x="46" y="146" width="9" height="12" rx="2" fill="{WOOD_D}"/><rect x="145" y="146" width="9" height="12" rx="2" fill="{WOOD_D}"/>'
    b += f'<rect x="40" y="52" width="120" height="98" rx="9" fill="{WOOD}"/><rect x="48" y="60" width="104" height="82" rx="4" fill="{CREAM}"/>'
    rows = [(74, 5, RED), (92, 3, BLUE), (110, 6, LEAF), (128, 4, GOLD)]
    for y, n, col in rows:
        b += f'<path d="M48 {y} H152" stroke="{WOOD_D}" stroke-width="2"/>'
        xs = [57 + 11 * i for i in range(n)] + [132, 143]
        for x in xs:
            b += f'<ellipse cx="{x}" cy="{y}" rx="5.4" ry="7" fill="{col}"/><ellipse cx="{x - 1.6}" cy="{y - 2.4}" rx="1.6" ry="2.2" fill="#fff" opacity=".35"/>'
    # a die in front
    b += '<g transform="rotate(-12 150 150)">'
    b += f'<rect x="136" y="139" width="30" height="30" rx="7" fill="#e5d9c3"/><rect x="134" y="136" width="30" height="30" rx="7" fill="#fff"/>'
    b += "".join(f'<circle cx="{x}" cy="{y}" r="2.7" fill="{INK}"/>' for x, y in ((142, 144), (156, 144), (149, 151), (142, 158), (156, 158)))
    b += "</g>"
    return svg(b, label="اعداد و مقدار")


def scene_time():
    b = backdrop("time")
    # alarm clock
    b += f'<path d="M66 132 L56 150 M114 132 L124 150" stroke="{BRASS_D}" stroke-width="5" stroke-linecap="round"/>'
    b += f'<circle cx="60" cy="58" r="13" fill="{GOLD}"/><circle cx="120" cy="58" r="13" fill="{GOLD}"/>'
    b += f'<rect x="86" y="44" width="8" height="10" rx="2" fill="{BRASS_D}"/>'
    b += f'<circle cx="90" cy="98" r="46" fill="{BRASS}"/><circle cx="90" cy="98" r="39" fill="{CREAM}"/>'
    for i in range(12):
        a = i * math.pi / 6
        r1, r2 = (31, 36) if i % 3 else (28, 36)
        b += f'<path d="M{f(90 + r1 * math.sin(a))} {f(98 - r1 * math.cos(a))} L{f(90 + r2 * math.sin(a))} {f(98 - r2 * math.cos(a))}" stroke="{INK}" stroke-width="{2.6 if i % 3 == 0 else 1.6}" stroke-linecap="round" opacity=".75"/>'
    b += f'<path d="M90 98 L90 74" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M90 98 L112 108" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    b += f'<circle cx="90" cy="98" r="4" fill="{RED}"/>'
    # calendar page
    b += f'<rect x="124" y="110" width="50" height="50" rx="7" fill="#fff"/><path d="M124 117 a7 7 0 0 1 7 -7 H167 a7 7 0 0 1 7 7 V124 H124 Z" fill="{RED}"/>'
    b += f'<rect x="134" y="105" width="4" height="10" rx="2" fill="{INK}" opacity=".7"/><rect x="160" y="105" width="4" height="10" rx="2" fill="{INK}" opacity=".7"/>'
    for r in range(3):
        for c in range(4):
            b += f'<rect x="{131 + c * 10}" y="{130 + r * 9}" width="6" height="5" rx="1.5" fill="{INK}" opacity=".18"/>'
    b += f'<circle cx="154" cy="141.5" r="6" fill="none" stroke="{RED}" stroke-width="2"/>'
    return svg(b, label="زمان و تقویم")


def scene_nature():
    b = backdrop("nature")
    b += f'<circle cx="146" cy="54" r="15" fill="{LEMON}"/>'
    b += f'<g fill="#fff"><ellipse cx="62" cy="62" rx="18" ry="9"/><ellipse cx="74" cy="55" rx="12" ry="10"/><ellipse cx="52" cy="58" rx="9" ry="7"/></g>'
    b += f'<path d="M26 152 L72 80 L102 124 L130 92 L176 152 Z" fill="#6f8fa8"/>'
    b += f'<path d="M72 80 L62 96 L68 93 L73 99 L79 93 L84 98 Z" fill="#fff"/>'
    b += f'<path d="M130 92 L121 105 L127 103 L131 108 L136 103 L140 106 Z" fill="#fff"/>'
    b += f'<path d="M102 124 L114 108 L130 92 L176 152 H120 Z" fill="#5e7d95" opacity=".55"/>'
    b += f'<ellipse cx="100" cy="160" rx="76" ry="16" fill="{LEAF}"/>'
    b += cedar(66, 160, 1.15) + cedar(140, 160, 0.8)
    for x, y in ((100, 158), (112, 162), (92, 165)):
        b += f'<circle cx="{x}" cy="{y}" r="2.2" fill="{LEMON}"/>'
    return svg(b, label="آب‌وهوا و طبیعت")


def scene_city():
    b = backdrop("city")
    # buildings
    blds = [(84, 80, 26, "#e9d3a8"), (110, 98, 22, "#e48a6a"), (132, 70, 22, "#cfd9e3"), (154, 112, 18, SAND)]
    for x, top, w, col in blds:
        b += f'<rect x="{x}" y="{top}" width="{w}" height="{156 - top}" fill="{col}"/>'
        for wy in range(top + 8, 148, 11):
            for wx in range(x + 5, x + w - 5, 8):
                b += f'<rect x="{wx}" y="{wy}" width="4" height="5" rx="1" fill="{BLUE}" opacity=".55"/>'
    b += f'<path d="M151 112 L163 100 L175 112 Z" fill="{RED}"/>'
    # sea + Raouché rock with its arch
    b += f'<path d="M24 152 H176 Q176 170 100 172 Q24 170 24 152 Z" fill="{SKY}"/>'
    b += f'<path d="M28 162 L32 124 Q36 102 54 100 Q76 98 82 122 L86 162 Z" fill="#c9a27a"/>'
    b += f'<path d="M64 100 Q78 104 82 122 L86 162 H76 L74 126 Q72 108 64 100 Z" fill="#b48c63"/>'
    b += f'<path d="M40 162 V146 a11 11 0 0 1 22 0 V162 Z" fill="{SKY}"/>'
    b += f'<path d="M30 160 q6 -3 12 0 M84 162 q6 -3 12 0 M120 160 q6 -3 12 0 M150 163 q6 -3 12 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>'
    # map pin
    b += f'<path d="M109 56 L121 76 L133 56 Z" fill="{RED}"/><circle cx="121" cy="52" r="13" fill="{RED}"/><circle cx="121" cy="52" r="5" fill="#fff"/>'
    return svg(b, label="شهر و مکان‌ها")


def scene_travel():
    b = backdrop("travel")
    # trail + plane
    b += f'<path d="M34 86 Q70 54 112 58" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>'
    plane = (
        f'<path d="M-4 0 L-14 17 H-6 L11 0 Z" fill="{BLUE}"/>'
        f'<path d="M-26 0 Q-26 -5 -18 -5 H18 Q28 -4 31 0 Q28 4 18 5 H-18 Q-26 5 -26 0 Z" fill="#fff"/>'
        f'<path d="M-4 0 L-12 -12 H-6 L9 0 Z" fill="{BLUE_D}"/>'
        f'<path d="M-23 -4 L-30 -15 H-24 L-15 -4 Z" fill="{RED}"/>'
        + "".join(f'<circle cx="{x}" cy="-1" r="1.4" fill="{BLUE}"/>' for x in (-8, -2, 4, 10))
        + f'<path d="M22 -3 Q27 -2 28 0 H21 Z" fill="{BLUE_D}"/>'
    )
    b += f'<g transform="translate(140 52) rotate(-14) scale(1.15)">{plane}</g>'
    # suitcase
    b += f'<path d="M88 94 V82 Q88 75 95 75 H105 Q112 75 112 82 V94" fill="none" stroke="#7a4a35" stroke-width="5"/>'
    b += f'<rect x="60" y="92" width="80" height="66" rx="11" fill="{CORAL}"/>'
    b += f'<rect x="76" y="92" width="7" height="66" fill="#c9533d"/><rect x="117" y="92" width="7" height="66" fill="#c9533d"/>'
    b += f'<circle cx="100" cy="114" r="10" fill="{GOLD}"/>' + cedar(100, 121, 0.28)
    b += f'<rect x="88" y="134" width="24" height="11" rx="3" fill="{LEAF}" transform="rotate(-8 100 139)"/>'
    b += f'<circle cx="74" cy="163" r="4.5" fill="{INK}"/><circle cx="126" cy="163" r="4.5" fill="{INK}"/>'
    return svg(b, label="رفت‌وآمد و سفر")


def scene_shopping():
    b = backdrop("shopping")
    # banknote behind
    b += f'<g transform="rotate(-16 64 108)"><rect x="30" y="92" width="68" height="34" rx="4" fill="#7fb77e"/>'
    b += f'<rect x="35" y="97" width="58" height="24" rx="2" fill="none" stroke="#c9e6c4" stroke-width="1.6"/><circle cx="64" cy="109" r="7" fill="#c9e6c4"/></g>'
    # bag
    b += f'<path d="M84 84 V72 Q84 60 100 60 Q116 60 116 72 V84" fill="none" stroke="#8c2a20" stroke-width="5" stroke-linecap="round"/>'
    b += f'<path d="M66 84 H134 L141 160 H59 Z" fill="{RED}"/><path d="M66 84 H134 L135 94 H65 Z" fill="#a52e22"/>'
    b += f'<circle cx="84" cy="90" r="2.2" fill="{CREAM}"/><circle cx="116" cy="90" r="2.2" fill="{CREAM}"/>'
    b += f'<circle cx="100" cy="124" r="15" fill="{CREAM}"/>' + heart(100, 125, 1.0, CORAL)
    # coins
    for i, y in enumerate((160, 152, 144)):
        b += f'<rect x="140" y="{y - 1}" width="32" height="7" fill="{BRASS_D}"/><ellipse cx="156" cy="{y + 6}" rx="16" ry="4.6" fill="{BRASS_D}"/><ellipse cx="156" cy="{y - 1}" rx="16" ry="4.6" fill="{GOLD}"/>'
    b += f'<ellipse cx="156" cy="143" rx="8" ry="2" fill="none" stroke="{BRASS_D}" stroke-width="1.4"/>'
    return svg(b, label="خرید و پول")


def scene_work():
    b = backdrop("work")
    # clipboard behind
    b += f'<rect x="114" y="48" width="48" height="64" rx="6" fill="#c99a5e"/><rect x="120" y="56" width="36" height="50" rx="2" fill="{CREAM}"/>'
    b += f'<rect x="128" y="44" width="20" height="9" rx="3" fill="{INK}" opacity=".75"/>'
    for i, h in enumerate((10, 18, 14, 24)):
        b += f'<rect x="{125 + i * 8}" y="{100 - h}" width="5" height="{h}" rx="1.5" fill="{(LEAF, GOLD, BLUE, CORAL)[i]}"/>'
    # briefcase
    b += f'<path d="M84 88 V78 Q84 70 92 70 H108 Q116 70 116 78 V88" fill="none" stroke="#6b4426" stroke-width="6"/>'
    b += f'<rect x="46" y="86" width="108" height="72" rx="11" fill="{WOOD_D}"/>'
    b += f'<path d="M46 112 H154" stroke="#6b4426" stroke-width="2.4"/>'
    b += f'<rect x="91" y="106" width="18" height="13" rx="3" fill="{GOLD}"/><rect x="97" y="111" width="6" height="3" rx="1.5" fill="{BRASS_D}"/>'
    b += f'<rect x="56" y="90" width="3" height="64" rx="1.5" fill="#fff" opacity=".12"/>'
    return svg(b, label="کار و شغل‌ها")


def scene_study():
    b = backdrop("study")
    # pencil behind
    b += f'<g transform="rotate(22 150 110)"><rect x="145" y="62" width="11" height="74" rx="1" fill="{LEMON}"/><rect x="145" y="56" width="11" height="8" rx="3" fill="#ef9aa0"/><rect x="145" y="63" width="11" height="3" fill="#b9b2a4"/>'
    b += f'<path d="M145 136 L150.5 150 L156 136 Z" fill="#f3d8a8"/><path d="M148.6 145 L150.5 150 L152.4 145 Z" fill="{INK}"/></g>'
    # books
    books = [(46, 140, 104, BLUE), (56, 124, 90, LEAF), (50, 108, 96, CORAL)]
    for x, y, w, col in books:
        b += f'<rect x="{x}" y="{y}" width="{w}" height="16" rx="3" fill="{col}"/><rect x="{x + w - 10}" y="{y + 3}" width="8" height="10" rx="1" fill="{CREAM}"/>'
        b += f'<rect x="{x + 10}" y="{y + 6}" width="{w // 3}" height="3" rx="1.5" fill="#fff" opacity=".45"/>'
    # graduation cap
    b += f'<path d="M80 92 V103 Q100 112 120 103 V92" fill="#3a3f4b"/>'
    b += f'<path d="M100 70 L142 85 L100 100 L58 85 Z" fill="#2f3542"/>'
    b += f'<path d="M100 85 L134 90 V104" fill="none" stroke="{GOLD}" stroke-width="2.2" stroke-linecap="round"/><rect x="131" y="102" width="6" height="10" rx="2" fill="{GOLD}"/>'
    b += f'<circle cx="100" cy="85" r="2.6" fill="{GOLD}"/>'
    return svg(b, label="مدرسه و دانشگاه")


def scene_media():
    b = backdrop("media")
    # wifi arcs + heart bubble around the phone
    for r in (8, 15, 22):
        b += f'<path d="M{f(152 - r * 0.7)} {f(66 - r * 0.7)} A{r} {r} 0 0 1 {f(152 + r * 0.7)} {f(66 - r * 0.7)}" fill="none" stroke="{BLUE}" stroke-width="3.4" stroke-linecap="round"/>'
    b += f'<circle cx="152" cy="68" r="3.4" fill="{BLUE}"/>'
    b += f'<circle cx="46" cy="84" r="15" fill="{CORAL}"/><path d="M40 96 L36 104 L46 98 Z" fill="{CORAL}"/>' + heart(46, 85, 0.85, "#fff")
    # phone
    b += f'<rect x="70" y="40" width="60" height="120" rx="12" fill="#2f3542"/><rect x="75" y="50" width="50" height="98" rx="5" fill="#eaf4f7"/>'
    b += f'<rect x="92" y="44" width="16" height="2.6" rx="1.3" fill="#5b6270"/><rect x="90" y="153" width="20" height="2.6" rx="1.3" fill="#5b6270"/>'
    b += f'<rect x="80" y="58" width="30" height="12" rx="6" fill="{GREEN}"/><rect x="90" y="75" width="30" height="12" rx="6" fill="#cfe3ec"/>'
    b += f'<circle cx="100" cy="118" r="15" fill="{RED}"/><path d="M96 111 L107 118 L96 125 Z" fill="#fff"/>'
    b += f'<circle cx="128" cy="44" r="6" fill="{CORAL}"/>'
    return svg(b, label="تلفن، اینترنت و رسانه")


def scene_papers():
    b = backdrop("papers")
    # document with a seal
    b += f'<g transform="rotate(8 126 108)"><rect x="98" y="62" width="58" height="80" rx="4" fill="#fff"/>'
    for y in (76, 86, 96, 106):
        b += f'<rect x="106" y="{y}" width="{42 if y != 106 else 26}" height="3.4" rx="1.7" fill="{INK}" opacity=".18"/>'
    b += f'<circle cx="140" cy="126" r="10" fill="none" stroke="{RED}" stroke-width="2.4"/><circle cx="140" cy="126" r="5" fill="{RED}" opacity=".75"/></g>'
    # passport
    b += f'<rect x="52" y="58" width="66" height="92" rx="7" fill="#24406b"/><rect x="52" y="58" width="8" height="92" rx="3" fill="#1b3152"/>'
    b += f'<rect x="70" y="70" width="38" height="4" rx="2" fill="{GOLD}"/>'
    b += f'<g fill="{GOLD}"><rect x="87" y="108" width="4" height="10" rx="1"/><ellipse cx="89" cy="106" rx="16" ry="4.4"/><ellipse cx="89" cy="98" rx="12.5" ry="4"/><ellipse cx="89" cy="91" rx="9" ry="3.6"/><ellipse cx="89" cy="85" rx="5.5" ry="3"/></g>'
    b += f'<rect x="72" y="128" width="34" height="3.6" rx="1.8" fill="{GOLD}" opacity=".8"/><rect x="78" y="136" width="22" height="3.6" rx="1.8" fill="{GOLD}" opacity=".6"/>'
    return svg(b, label="کارهای اداری و قانون")


def scene_feelings():
    b = backdrop("feelings")
    b += heart(142, 62, 2.0, CORAL) + heart(166, 88, 0.8, GOLD)
    # happy face
    b += f'<circle cx="84" cy="102" r="40" fill="{GOLD}"/>'
    b += f'<path d="M66 94 Q72 87 78 94 M90 94 Q96 87 102 94" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    b += f'<path d="M68 108 Q84 128 100 108 Z" fill="{INK}"/><path d="M75 117 Q84 124 93 117 Q84 113 75 117 Z" fill="{CORAL}"/>'
    b += f'<circle cx="62" cy="108" r="5" fill="{CORAL}" opacity=".45"/><circle cx="106" cy="108" r="5" fill="{CORAL}" opacity=".45"/>'
    # sad little face
    b += f'<circle cx="146" cy="134" r="22" fill="#8fb8d8"/>'
    b += f'<circle cx="139" cy="131" r="2.2" fill="{INK}"/><circle cx="153" cy="131" r="2.2" fill="{INK}"/>'
    b += f'<path d="M139 144 Q146 138 153 144" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>'
    b += f'<path d="M156 136 Q159 142 156 145 Q153 142 156 136 Z" fill="#fff"/>'
    return svg(b, label="احساسات و اخلاق")


def scene_describe():
    b = backdrop("describe")
    # big / small blocks
    b += f'<rect x="38" y="112" width="44" height="44" rx="8" fill="{CORAL}"/><rect x="88" y="136" width="20" height="20" rx="5" fill="{BLUE}"/>'
    # magnifying glass with a star inside
    b += f'<path d="M140 108 L166 140" stroke="{WOOD_D}" stroke-width="11" stroke-linecap="round"/>'
    b += f'<circle cx="122" cy="84" r="32" fill="{BRASS}"/><circle cx="122" cy="84" r="25" fill="#d9eef5"/>'
    star = " ".join(f"{'M' if i == 0 else 'L'}{f(122 + (13 if i % 2 == 0 else 5.5) * math.sin(i * math.pi / 5))} {f(86 - (13 if i % 2 == 0 else 5.5) * math.cos(i * math.pi / 5))}" for i in range(10)) + " Z"
    b += f'<path d="{star}" fill="{GOLD}"/>'
    b += f'<path d="M106 72 Q110 64 118 62" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>'
    for x, y, r in ((50, 70, 5), (70, 52, 3.4), (164, 60, 4)):
        b += f'<path d="M{x} {y - r * 2} Q{x} {y} {x + r * 2} {y} Q{x} {y} {x} {y + r * 2} Q{x} {y} {x - r * 2} {y} Q{x} {y} {x} {y - r * 2} Z" fill="{GOLD}"/>'
    return svg(b, label="صفت‌های پرکاربرد")


def scene_leisure():
    b = backdrop("leisure")
    # music notes
    for x, y, c in ((56, 66, GREEN), (80, 50, CORAL)):
        b += f'<ellipse cx="{x}" cy="{y}" rx="5.5" ry="4.2" transform="rotate(-20 {x} {y})" fill="{c}"/><path d="M{x + 5} {y - 1} V{y - 22} Q{x + 10} {y - 18} {x + 13} {y - 12}" fill="none" stroke="{c}" stroke-width="2.4" stroke-linecap="round"/>'
    # oud
    b += f'<g transform="rotate(-32 128 120)">'
    b += f'<rect x="122" y="40" width="12" height="52" rx="3" fill="{WOOD_D}"/><path d="M122 42 L116 30 H126 L134 42 Z" fill="#6b4426"/>'
    b += f'<ellipse cx="128" cy="124" rx="28" ry="34" fill="{WOOD}"/>'
    for dx in (-16, -8, 0, 8, 16):
        b += f'<path d="M{128 + dx} {92 + abs(dx) * 0.6} Q{128 + dx * 1.15} 124 {128 + dx} {156 - abs(dx) * 0.6}" fill="none" stroke="{WOOD_D}" stroke-width="1" opacity=".5"/>'
    b += f'<circle cx="128" cy="112" r="7" fill="#6b4426"/><circle cx="128" cy="112" r="9.5" fill="none" stroke="{BRASS_L}" stroke-width="1.4"/>'
    b += f'<rect x="120" y="140" width="16" height="4" rx="2" fill="#6b4426"/>'
    b += f'<path d="M125 44 V142 M128 44 V142 M131 44 V142" stroke="{CREAM}" stroke-width=".8" opacity=".8"/></g>'
    # football
    b += f'<circle cx="70" cy="132" r="26" fill="#fff"/>'
    pent = " ".join(f"{'M' if i == 0 else 'L'}{f(70 + 9 * math.sin(i * 2 * math.pi / 5))} {f(132 - 9 * math.cos(i * 2 * math.pi / 5))}" for i in range(5)) + " Z"
    b += f'<path d="{pent}" fill="{INK}"/>'
    for i in range(5):
        a = i * 2 * math.pi / 5
        b += f'<path d="M{f(70 + 9 * math.sin(a))} {f(132 - 9 * math.cos(a))} L{f(70 + 19 * math.sin(a))} {f(132 - 19 * math.cos(a))}" stroke="{INK}" stroke-width="1.6"/>'
        b += f'<circle cx="{f(70 + 20 * math.sin(a + 0.63))}" cy="{f(132 - 20 * math.cos(a + 0.63))}" r="4" fill="{INK}"/>'
    b += f'<circle cx="70" cy="132" r="26" fill="none" stroke="{INK}" stroke-width="1.4" opacity=".25"/>'
    return svg(b, label="ورزش و سرگرمی")


def scene_faith():
    b = backdrop("faith")
    # mosque: minaret + dome
    b += f'<rect x="32" y="76" width="12" height="82" fill="#ead6ad"/><path d="M30 78 L38 60 L46 78 Z" fill="{GREEN}"/><rect x="29" y="96" width="18" height="4" rx="2" fill="#d9c08e"/>'
    b += f'<rect x="44" y="112" width="52" height="46" fill="{SAND}"/>'
    b += f'<path d="M48 114 Q48 84 70 82 Q92 84 92 114 Z" fill="{GREEN}"/><rect x="69" y="72" width="2.4" height="10" fill="{GOLD}"/>'
    b += f'<path d="M70 62 A6 6 0 1 0 70 74 A4.6 4.6 0 1 1 70 62 Z" fill="{GOLD}"/>'
    b += f'<path d="M62 158 V140 a8 8 0 0 1 16 0 V158 Z" fill="{GREEN_D}"/>'
    # church: bell tower with red roof and cross
    b += f'<rect x="104" y="110" width="56" height="48" fill="#f3e3c3"/><path d="M100 112 L132 90 L164 112 Z" fill="{RED}"/>'
    b += f'<rect x="138" y="70" width="20" height="44" fill="#ead6ad"/><path d="M135 72 L148 54 L161 72 Z" fill="{RED}"/>'
    b += f'<rect x="146.8" y="38" width="2.6" height="16" fill="{GOLD}"/><rect x="142" y="43" width="12" height="2.6" fill="{GOLD}"/>'
    b += f'<path d="M143 94 V86 a5 5 0 0 1 10 0 V94 Z" fill="#7a6a58"/><circle cx="148" cy="90" r="2.4" fill="{GOLD}"/>'
    b += f'<path d="M124 158 V142 a8 8 0 0 1 16 0 V158 Z" fill="#9a4a35"/>'
    b += f'<circle cx="118" cy="126" r="5" fill="{BLUE}"/>'
    return svg(b, label="دین و مناسبت‌ها")


def scene_actions():
    b = backdrop("actions")
    # circular arrow
    b += f'<path d="M58 86 A44 44 0 0 1 146 70" fill="none" stroke="{GREEN}" stroke-width="7" stroke-linecap="round"/>'
    b += f'<path d="M136 56 L152 74 L130 78 Z" fill="{GREEN}"/>'
    # speed lines
    for y, w in ((116, 26), (128, 18), (140, 24)):
        b += f'<rect x="{44 - w}" y="{y}" width="{w}" height="5" rx="2.5" fill="{GOLD}"/>'
    # sneaker
    b += f'<path d="M50 146 Q50 116 66 110 L86 104 Q94 118 112 120 L146 124 Q162 127 162 142 V148 H50 Z" fill="{BLUE}"/>'
    b += f'<path d="M86 104 Q94 118 112 120 L116 128 Q94 128 82 112 Z" fill="{BLUE_D}" opacity=".5"/>'
    b += f'<rect x="46" y="146" width="120" height="10" rx="5" fill="{CREAM}"/><rect x="46" y="153" width="120" height="4" rx="2" fill="#d9c9a8"/>'
    b += f'<path d="M92 114 L100 108 M98 118 L106 112 M104 120 L112 114" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'
    b += f'<path d="M124 132 L150 134 M120 140 L154 141" stroke="{CREAM}" stroke-width="3" stroke-linecap="round"/>'
    b += f'<path d="M54 132 Q58 120 70 116" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>'
    return svg(b, label="فعل‌های پرکاربرد")


def scene_pronouns():
    g = 174
    b = backdrop("pronouns")
    left, right = dict(x=60, s=0.95), dict(x=142, s=0.95)
    b += person(left["x"], g, left["s"], shirt=CORAL, pants="#3e4a5c", skin=SKIN[1], hair="short", hair_color=HAIR_DARK,
                arms=(None, (110, g - 92)))
    b += person(right["x"], g, right["s"], shirt=GREEN, dress=True, skin=SKIN[0], hair="bun", hair_color=HAIR_AUBURN,
                arms=((138, g - 74), None))
    # the pointing finger on the left hand
    b += f'<rect x="110" y="{g - 93.6}" width="9" height="3.4" rx="1.7" fill="{SKIN[1]}"/>'
    # «me / you» bubbles: one person, two people
    b += f'<rect x="38" y="30" width="34" height="24" rx="12" fill="{CREAM}"/><path d="M50 52 L48 60 L58 53 Z" fill="{CREAM}"/>'
    b += f'<circle cx="55" cy="38" r="4" fill="{GOLD}"/><path d="M48 49 a7 6 0 0 1 14 0 Z" fill="{GOLD}"/>'
    b += f'<rect x="128" y="30" width="40" height="24" rx="12" fill="{CREAM}"/><path d="M148 52 L152 60 L142 53 Z" fill="{CREAM}"/>'
    b += f'<circle cx="142" cy="38" r="4" fill="{BLUE}"/><path d="M135 49 a7 6 0 0 1 14 0 Z" fill="{BLUE}"/>'
    b += f'<circle cx="155" cy="38" r="4" fill="{CORAL}"/><path d="M148 49 a7 6 0 0 1 14 0 Z" fill="{CORAL}"/>'
    return svg(b, label="ضمیر و اشاره")


def scene_function():
    b = backdrop("function", shadow=False)
    # question bubble
    b += f'<circle cx="84" cy="82" r="38" fill="{GREEN}"/><path d="M62 108 L52 128 L78 116 Z" fill="{GREEN}"/>'
    b += f'<path d="M72 72 Q72 58 85 58 Q98 58 98 70 Q98 79 86 84 V92" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
    b += f'<circle cx="86" cy="104" r="4.6" fill="#fff"/>'
    # exclamation bubble
    b += f'<circle cx="146" cy="70" r="22" fill="{CORAL}"/><path d="M158 86 L168 98 L150 90 Z" fill="{CORAL}"/>'
    b += f'<rect x="143" y="56" width="6" height="18" rx="3" fill="#fff"/><circle cx="146" cy="81" r="3.4" fill="#fff"/>'
    # two puzzle pieces clicking together
    b += f'<rect x="114" y="122" width="34" height="34" rx="5" fill="{BLUE}"/><circle cx="131" cy="122" r="7" fill="{BLUE}"/>'
    b += f'<rect x="78" y="122" width="34" height="34" rx="5" fill="{GOLD}"/><circle cx="114" cy="139" r="7.5" fill="{GOLD}"/><circle cx="95" cy="156" r="7" fill="{GOLD}"/>'
    return svg(b, label="کلمه‌های کاربردی")


SCENES.update({
    "numbers": scene_numbers, "time": scene_time, "nature": scene_nature, "city": scene_city,
    "travel": scene_travel, "shopping": scene_shopping, "work": scene_work, "study": scene_study,
    "media": scene_media, "papers": scene_papers, "feelings": scene_feelings, "describe": scene_describe,
    "leisure": scene_leisure, "faith": scene_faith, "actions": scene_actions, "pronouns": scene_pronouns,
    "function": scene_function,
})
