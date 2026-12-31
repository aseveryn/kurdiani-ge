"""Line drawings that explain an idea in a project's story (content/projects/
<slug>/*.svg, placed by story.<lang>.txt). Buildings are ink, people are wine.

    python3 schemes.py            draws them all again
"""
import math
import os
import random

HERE = os.path.dirname(os.path.abspath(__file__))


def person(x, y, h, i, robe=False):
    """A standing figure, feet at (x, y), h tall, in a robe or in trousers.
    i: its turn to appear."""
    X, Y = (lambda k: f"{x + h * k:.1f}"), (lambda k: f"{y - h * k:.1f}")
    legs = (f"L{X(.17)} {Y(0)}H{X(-.17)}Z" if robe else
            f"L{X(.115)} {Y(.45)}L{X(.10)} {Y(0)}H{X(.02)}L{X(0)} {Y(.40)}L{X(-.02)} {Y(0)}H{X(-.10)}L{X(-.115)} {Y(.45)}Z")
    return (f'<g class="p" style="--i:{i}"><circle cx="{x:.1f}" cy="{Y(.915)}" r="{h * .082:.1f}"/>'
            f'<path d="M{X(-.15)} {Y(.70)}Q{X(-.14)} {Y(.82)} {X(-.05)} {Y(.825)}H{X(.05)}'
            f'Q{X(.14)} {Y(.82)} {X(.15)} {Y(.70)}{legs}"/></g>')


def svg(w, h, body, y0=0, near=0, below=0):
    """near: how much closer a phone looks at the middle of a wide drawing.
    below: empty paper under the ground, there only to match a neighbour; a
    phone shows them one under the other and leaves it out."""
    near = f' style="--near:{near}"' if near else f' style="--below:{below}"' if below else ""
    return (f'<svg viewBox="0 {y0} {w} {h}" aria-hidden="true" focusable="false"{near}>{"".join(body)}</svg>\n')


def path(d, cls="l"):
    return f'<path class="{cls}" d="{d}"/>'


# ------------------------------------------------ the other projects
# l: ink, t: thin ink, w: a wine line and f: a wine shape, both of which come
# into view after the building stands, in the order of i.

def wine(d, i=0, cls="w"):
    return f'<path class="{cls} a" style="--i:{i}" d="{d}"/>'


def arrow(points, i=0, head=7):
    """A wine line through the points with a small arrow head at its end."""
    (x0, y0), (x1, y1) = points[-2:]
    a = math.atan2(y1 - y0, x1 - x0)
    tip = "".join(f"M{x1:.1f} {y1:.1f}L{x1 - head * math.cos(a + s):.1f} {y1 - head * math.sin(a + s):.1f}" for s in (-.5, .5))
    return wine("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points) + tip, i)


def curve(points, i=0, head=7):
    """The same, bent: four points of a cubic curve."""
    (_, _), (_, _), (x2, y2), (x1, y1) = points
    a = math.atan2(y1 - y2, x1 - x2)
    tip = "".join(f"M{x1:.1f} {y1:.1f}L{x1 - head * math.cos(a + s):.1f} {y1 - head * math.sin(a + s):.1f}" for s in (-.5, .5))
    p = [f"{x:.1f} {y:.1f}" for x, y in points]
    return wine(f"M{p[0]}C{p[1]} {p[2]} {p[3]}{tip}", i)


def panel(x, y, w, h, cols, rows):
    """A Soviet panel house: the same window over and over."""
    out = [path(f"M{x} {y + h}V{y}H{x + w}V{y + h}")]
    cw, rh, d = w / cols, h / rows, ""
    for r in range(rows):
        for c in range(cols):
            a, b = x + cw * (c + .28), y + rh * (r + .30)
            d += f"M{a:.1f} {b:.1f}h{cw * .44:.1f}v{rh * .42:.1f}h{-cw * .44:.1f}z"
    return "".join(out) + path(d, "t")


def cgc_protest():
    """One sharp building in a street of panel houses."""
    G, out = 236, [path("M0 236H1200", "g")]
    for x, w, h, c, r in ((14, 170, 150, 10, 9), (206, 130, 168, 8, 9), (356, 170, 150, 10, 9),
                          (760, 170, 150, 10, 9), (950, 112, 168, 7, 9), (1080, 108, 150, 7, 9)):
        out.append(panel(x, G - h, w, h, c, r))
    out.append(wine(f"M560 {G}L716 18L718 {G}Z", 4, "f"))
    out.append('<path class="hole a" style="--i:8" d="M688 78L708 50V206H688Z"/>')
    return svg(1200, 246, out, near=1.75)


def cgc_sides():
    """Two views of the architect's model, traced; the wall of triangles is
    laid over a bent quadrangle."""
    out, k = [path("M0 236H1200", "g")], .47

    def put(dx, pts, cls="l", close=False):
        return path("M" + "L".join(f"{dx + x * k:.1f} {236 - (470 - y) * k:.1f}" for x, y in pts) + ("Z" if close else ""), cls)

    def net(dx, left, right, rows, cols):
        """Triangles between two edges, each a function of 0 (top) to 1 (foot)."""
        P = lambda u, v: tuple(a + (b - a) * u for a, b in zip(left(v), right(v)))
        for j in range(rows):
            for i in range(cols):
                a, b = i / cols, (i + 1) / cols
                out.append(put(dx, (P(a, (j + 1) / rows), P((a + b) / 2, j / rows), P(b, (j + 1) / rows)), "t", True))
    mix = lambda p, q: (lambda v: (p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v))
    # towards the wall of triangles
    out.append(put(110, ((245, 420), (252, 140), (658, 55), (678, 470), (275, 470)), "l", True))
    out.append(put(110, ((275, 470), (658, 55))))
    out.append(put(110, ((622, 118), (654, 84), (666, 400), (626, 402)), "l", True))
    net(110, mix((252, 140), (245, 420)), mix((658, 55), (275, 470)), 3, 4)
    # along the edge
    bend = lambda v: (467 + 323 * v ** 2.1, 30 + 438 * v)
    out.append(put(620, ((145, 470), (467, 18), (467, 470)), "l", True))
    out.append(put(620, ((404, 128), (452, 60), (452, 420), (400, 420)), "l", True))
    out.append(put(620, [bend(q / 20) for q in range(21)] + [(467, 470)]))
    net(620, lambda v: (467, 30 + 440 * v), bend, 4, 3)
    for n, x in enumerate((196, 212, 566, 640, 1062)):
        out.append(person(x, 236, 19, 3 * n))
    return svg(1200, 246, out)


def embassy():
    """Across the house: planted terraces outside, a winter garden within."""
    G, out = 262, [path("M0 262H1200", "g")]
    levels = ((190, 1010, 262, 200), (262, 938, 200, 138), (334, 866, 138, 76))
    for n, (a, b, lo, hi) in enumerate(levels):
        out.append(path(f"M{a} {lo}V{hi - 9}H{a + 8}V{hi}H490M{b} {lo}V{hi - 9}H{b - 8}V{hi}H710M490 {lo}V{hi}M710 {lo}V{hi}"))
        out.append(path("".join(f"M{x} {lo}v-42h20v42" for x in (*range(a + 26, 470, 44), *range(730, b - 40, 44))), "t"))
    out.append(path("M490 76L600 22L710 76M545 49V262M655 49V262"))                    # glass roof and columns
    out.append(path("M490 76H710M527 58V76M563 40V76M600 22V76M637 40V76M673 58V76", "t"))
    n = 0
    for a, b, lo, hi in levels:
        out.append(leaves(a - 13, a + 12, hi - 10, n, 3 * n, 52)); out.append(leaves(b - 12, b + 13, hi - 10, n + 9, 3 * n + 1, 52)); n += 1
    out.append(leaves(518, 545, 138, 31, 9, 40)); out.append(leaves(656, 683, 138, 32, 9, 40))
    out.append(leaves(518, 545, 200, 33, 10, 40)); out.append(leaves(656, 683, 200, 34, 10, 40))
    for x in (572, 626):                                                               # tables
        out.append(path(f"M{x - 9} 246h18M{x} 246v16"))
    k = 14
    for x, y in ((556, 262), (588, 262), (610, 262), (642, 262), (676, 262), (238, 200), (252, 200), (956, 200), (314, 138), (902, 138), (888, 138)):
        out.append(person(x, y, 27, k)); k += 1
    for s, x in ((1, 96), (-1, 1104)):                                                 # the wall towards the street
        out.append(path(f"M{x} 262V214H{x + 10 * s}V262"))
    return svg(1200, 272, out, near=1.3)


def round_tower(x, w, y, G, roof, i, battle=False):
    d = f"M{x} {G}V{y}H{x + w}V{G}Z"
    if battle:
        n = 5
        s = w / (2 * n - 1)
        d = f"M{x} {G}V{y}" + "".join(f"h{s:.1f}v8h{s:.1f}v-8" for _ in range(n - 1)) + f"h{s:.1f}V{G}Z"
    return wine(d + (f"M{x - 8} {y}L{x + w / 2} {y - roof}L{x + w + 8} {y}Z" if roof else ""), i, "f")


def argo_rooms():
    """A dining hall with closed cabins: nobody sees anybody."""
    out = [path("M110 24H650V286H110Z")]
    n = 0
    for k in range(6):
        x = 110 + 90 * k
        out.append(path(f"M{x} 24V98H{x + 28}M{x + 52} 98H{x + 90}V24M{x} 286V212H{x + 28}M{x + 52} 212H{x + 90}V286"))
        for y in (62, 248):
            out.append(path(f"M{x + 32} {y - 11}h26v22h-26z", "t"))
            for dx, dy in ((26, 0), (64, 0)):
                out.append(f'<circle class="p" style="--i:{n}" cx="{x + dx}" cy="{y + dy}" r="5"/>'); n += 1
    return svg(760, 310, out)


def cafe_market():
    """The market: boxes, stalls, a panel house, and the tent."""
    G, out = 236, [path("M0 236H1200", "g")]
    out.append(panel(40, 66, 420, 170, 22, 9)); out.append(panel(812, 82, 340, 154, 18, 8))
    white = lambda d: f'<path class="paper" d="{d}"/>'
    for x, y, w, h in ((20, 196, 104, 40), (132, 196, 104, 40), (60, 156, 104, 40), (250, 204, 60, 32), (322, 196, 104, 40),
                       (846, 196, 104, 40), (900, 156, 104, 40), (962, 196, 104, 40), (1080, 204, 60, 32)):
        out.append(white(f"M{x} {y}h{w}v{h}h{-w}z"))
        if w > 90:
            out.append(path("".join(f"M{x + 8 * q} {y + 5}v{h - 10}" for q in range(1, 13)), "t"))
        else:
            out.append(path(f"M{x - 5} {y}l9 -12h{w - 8}l9 12M{x + 8} {y + 8}h{w - 16}v12h{16 - w}z", "t"))
    out.append(white("M520 236V196Q640 176 760 196V236Z"))
    out.append(white("M640 34L616 60H664Z"))
    out.append(wine("M480 188L616 60H664L800 188Q640 214 480 188Z", 2, "f"))
    out.append(path("M560 236V196M600 236V200M640 236V201M680 236V200M720 236V196", "t"))
    top, low = ((414, 236), (540, 160), (680, 92), (772, 98)), ((442, 236), (556, 178), (690, 128), (758, 130))
    band = ("M414 236C540 160 680 92 772 98C846 104 850 170 818 214L792 206C814 168 806 134 758 130C690 128 556 178 442 236Z")
    out.append(f'<path class="hole a" style="--i:7" d="{band}"/>')
    bez = lambda p, t: tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(*p))
    out.append(wine(band + "".join("M%.1f %.1fL%.1f %.1f" % (*bez(top, t), *bez(low, t)) for t in (.2, .34, .47, .59, .7, .8, .9)) + "M812 110L784 138M838 146L802 156M836 184L804 180", 8))
    out += [person(x, G, 25, 16 + n) for n, x in enumerate((474, 488, 580, 660, 698, 790, 804))]
    return svg(1200, 246, out, near=1.75)


def aleksidze_screen():
    """Two storeys behind the cut. The glass follows the slope, the sun falls
    straight on it, air goes in below the glass and out above it."""
    F, tan, y0, out = 124, 1.75, 300, []
    edge = lambda n: 250 + n * F / tan                      # the front of storey n
    glass = lambda y: 212 + (y0 - y) / tan
    for n in range(3):
        y = y0 - n * F
        out.append(path(f"M760 {y}H{edge(n):.1f}V{y + 9}H760"))
        if n < 2:
            out.append(path(f"M{edge(n) + 4:.1f} {y}V{y - 38}M{edge(n) + 132:.1f} {y}V{y - F + 9}", "t"))
    out.append(path(f"M{glass(322):.1f} 322L{glass(20):.1f} 20", "t"))                # the steel behind it
    for n in range(2):
        lo, hi = y0 - n * F - 14, y0 - (n + 1) * F + 24
        out.append(path(f"M{glass(lo):.1f} {lo}L{glass(hi):.1f} {hi}L{glass(hi) - 7:.1f} {hi - 4}L{glass(lo) - 7:.1f} {lo - 4}Z"))
        for q in range(3):
            y = lo - 14 - q * 29
            x = glass(y) - 9
            out.append(arrow(((x - 112, y - 5 - 112 / tan), (x, y - 5)), 2 * q + n))
        out.append(curve(((glass(lo) - 34, lo + 22), (glass(lo) + 34, lo + 14), (glass(hi + 20) + 34, hi + 30), (glass(hi) - 8, hi - 22)), 9 + 3 * n))
        out.append(person(edge(n) + 78, y0 - n * F, 72, 16 + 2 * n, robe=bool(n)))
    out.append('<circle class="f a" style="--i:0" cx="52" cy="4" r="15"/>')
    return svg(760, 346, out, -26)


def polyclinic_air():
    """Section, 12 units a metre: air goes in at the windows, over the heads,
    and up through the court."""
    G, a, b, out = 262, 200, 560, []
    out.append(path(f"M0 {G}H760", "g"))
    y, top = G - 60, G - 96
    for x in (a - 16, b):
        out.append(path(f"M{x} {G}V{y}H{x + 16}V{G}"))
    out.append(path(f"M{a} {G - 18}H{b}"))
    out.append(path(f"M{a - 16} {y}V{top}H330V{y}ZM430 {y}H{b + 16}V{top}H430Z"))
    out.append(path(f"M330 {top}L380 {top - 18}L430 {top}M330 {top}H430", "t"))
    for k in (1, 2):
        lo, hi = top - 42 * (k - 1), top - 42 * k
        for s, x, c in ((1, a - 30, 330), (-1, b + 30, 430)):
            out.append(path(f"M{x} {lo}V{lo - 14}M{x} {lo - 37}V{hi}H{c}V{lo - 37}M{c} {lo - 14}V{lo}H{x}"))
            out.append(path(f"M{x} {lo - 14}V{lo - 37}M{c} {lo - 14}V{lo - 37}", "t"))
            m = lo - 29
            out.append(curve(((x - s * 74, m), (x + s * 40, m), (c - s * 40, m), (c + s * (34 - 4 * k), m - 34)), 4 * k + (s < 0)))
            for q in (0, 1):
                out.append(person(x + s * (34 + 70 * q + 9 * k), lo, 21, 18 + 2 * k + q))
    hi = top - 84
    out.append(path(f"M306 {hi}V{hi - 26}M454 {hi}V{hi - 26}M296 {hi - 26}H464V{hi - 33}H296Z"))
    out.append(path("".join(f"M{x} {hi}V{hi - 26}" for x in (*range(311, 330, 5), *range(431, 454, 5))), "t"))
    for k in (-1, 1):
        out.append(curve(((380 + 9 * k, top - 40), (380 + 9 * k, top - 88), (380 + 24 * k, hi - 13), (380 + 122 * k, hi - 16)), 14))
    out += [person(x, G - 18, 21, 26 + n) for n, x in enumerate((238, 250, 330, 402, 414, 500))]
    return svg(760, 246, out, 24)


DOME = ((206, 0), (174, 15), (152, 33), (133, 54), (116, 77), (101, 99), (86, 119), (67, 136), (42, 148), (17, 153), (0, 154))


def bare_tree(x, G, h, seed, lean=0):
    """A tree without leaves, as they stand round the office in Rustavi."""
    rnd, thick, thin = random.Random(seed), [], []
    def grow(x, y, angle, length, depth):
        x1, y1 = x + length * math.sin(angle), y - length * math.cos(angle)
        mx, my = (x + x1) / 2 + rnd.uniform(-.1, .1) * length, (y + y1) / 2
        (thick if depth < 2 else thin).append(f"M{x:.0f} {y:.0f}Q{mx:.0f} {my:.0f} {x1:.0f} {y1:.0f}")
        if depth < 5:
            for turn in ((-.42, .36) if depth else (-.3, .28)):
                grow(x1, y1, angle * .8 + turn + rnd.uniform(-.16, .16), length * rnd.uniform(.62, .8), depth + 1)
    grow(x, G, lean, h * .34, 0)
    return path("".join(thick)) + path("".join(thin), "t")


def dome_sheet():
    """The trees round the house; moves.js draws the box and the dome."""
    G = 330
    trees = [(96, 300, 3, .05), (250, 235, 8, -.06), (952, 250, 5, .07), (1104, 310, 12, -.04)]
    return moving("dome", 436, -60, body=[path(f"M-400 {G}H1600", "g")] + [bare_tree(x, G, h, n, lean) for x, h, n, lean in trees])


def tower(out, cx, G, turn, R=72, H=232, floors=20):
    """The tower. Four smooth walls stand round it, 90 degrees apart (counted in
    the project's own film): one edge of each is upright, at the angle turn, the
    other climbs away from it, and glass lies deep between the two. Balconies
    fill the rest. Returns the walls and the glass."""
    sin = lambda a: math.sin(math.radians(a))
    r = lambda h: R * (.94 + .10 * math.sin(math.pi * (.15 + .75 * h)))
    wide = lambda h: max(0, min(81, 120 * (h - .22)))                                   # of a wall, in degrees
    y = lambda h: G - H * h
    ks = range(25)
    out.append(path("M" + "L".join(f"{cx - r(k / 24):.1f} {y(k / 24):.1f}" for k in ks) + "M" + "L".join(f"{cx + r(k / 24):.1f} {y(k / 24):.1f}" for k in ks)))
    d = ""
    for f in range(1, floors):
        h = f / floors
        for s in range(-2, 3):                                                          # from an upright edge to the next wall
            a, b = max(-90, turn + 90 * s), min(90, turn + 90 * (s + 1) - wide(h))
            if b - a > 2:
                d += f"M{cx + r(h) * sin(a) - 4 * (a == -90):.1f} {y(h):.1f}H{cx + r(h) * sin(b) + 4 * (b == 90):.1f}"
    out.append(path(d, "t"))
    walls, glass = [], []
    for s in range(-1, 3):
        left, right, g0, g1 = [], [], [], []
        for k in range(61):
            h = 1.035 - k / 60 * .815
            w, end = wide(h), turn + 90 * s
            a, b = max(end - w, -90), min(end, 90)
            if b <= a or w <= 0:
                continue
            q = r(min(h, 1))
            x0, x1, deep = q * sin(a), q * sin(b), q * (1 - .42 * w / 81)
            left.append((cx + x0, y(h))); right.append((cx + x1, y(h)))
            p0, p1 = (min(x1, max(x0, deep * sin(max(-90, min(90, end - w * t))))) for t in (.80, .38))
            if p1 - p0 > .4 and h < .99:
                g0.append((cx + p0, y(h))); g1.append((cx + p1, y(h)))
        for run, to in (((left, right), walls), ((g0, g1), glass)):
            if len(run[0]) > 2:
                to.append("M" + "L".join(f"{x:.1f} {v:.1f}" for x, v in run[0] + run[1][::-1]) + "Z")
    return walls, glass


def tornado_turn():
    """The same tower four times on a quarter of the way round it."""
    G, out = 280, [path("M0 280H1200", "g")]
    for n in range(4):
        cx = 150 + 300 * n
        walls, glass = tower(out, cx, G - 20, -64 + 22.5 * n)
        for k, d in enumerate(walls):
            out.append(wine(d, 5 * n + 2 * k, "f"))
        for k, d in enumerate(glass):
            out.append(wine(d, 5 * n + 2 * k, "hole"))
        out.append(path(f"M{cx - 30} {G - 252}V{G - 264}M{cx + 30} {G - 252}V{G - 264}M{cx - 44} {G - 264}H{cx + 44}"))
        folds = [(-134, 0), (-104, -26), (-78, -7), (-48, -34), (-18, -9), (14, -36), (44, -9), (76, -30), (102, -7), (134, 0)]
        out.append('<path class="paper" d="M' + "L".join(f"{cx + x} {G + v}" for x, v in folds) + 'Z"/>')
        out.append(path("".join(f"M{cx + x} {G + v}L{cx + x + dx} {G}" for (x, v), dx in zip(folds[1:-1:2], (10, 8, -8, -10))), "t"))
    return svg(1200, 286, out, 4)


def leaves(x0, x1, y, seed, i=0, drop=20):
    """Greenery hanging over a parapet: strands of small leaves, longest at
    the edge itself."""
    rnd, d, x = random.Random(seed), "", x0
    while x < x1:
        long, h, side = drop * rnd.uniform(.45, 1) * (1 - .55 * abs((x - x0) / (x1 - x0) - .4)), 0, 1
        while h < long:
            w = rnd.uniform(3.2, 5.4) * side
            d += f"M{x:.1f} {y + h:.1f}q{w:.1f} -1 {w * 1.1:.1f} 4.2q{-w * .9:.1f} 0 {-w * 1.1:.1f} -4.2z"
            h, side = h + 3.4, -side
        x += rnd.uniform(3.2, 5.2)
    return wine(d, i, "f")


def wave_section():
    """Across the house, 11 units a metre: room 6, corridor 2, court 12,
    corridor 2, room 6; a glass canopy over every balcony."""
    G, k, fh, n, cx, out = 330, 11, 35, 7, 380, []
    half, H = 15.8 * k, fh * n + 52
    shell = lambda y: half * max(0, 1 - ((G - y) / H) ** 2.9) ** .46                    # half its width at a height
    ys = [G - H * math.sin(math.pi / 2 * q / 60) for q in range(61)]
    out.append(path(f"M0 {G}H760", "g"))
    out.append(path("M" + "L".join(f"{cx - shell(y):.1f} {y:.1f}" for y in ys) + "L" + "L".join(f"{cx + shell(y):.1f} {y:.1f}" for y in ys[::-1])))
    hall = G - fh * (n - 1)
    d, thin, i = "", "", 0
    for f in range(1, n):
        y = G - fh * f
        for s in (-1, 1):
            end = cx + s * shell(y)
            d += f"M{end:.1f} {y}H{cx + s * 6 * k}"
            if f < n - 1:
                thin += f"M{end - s * 15:.1f} {y}V{y - fh}"                            # the glass of the room
                out.append(wine(f"M{cx + s * shell(y - fh + 2):.1f} {y - fh + 2}L{cx + s * (shell(y - fh / 2) + 15):.1f} {y - fh / 2 + 3:.1f}", 2 * f + (s > 0)))
    d += f"M{cx - 6 * k} {hall}H{cx + 6 * k}M{cx - 6 * k} {G}V{hall}M{cx + 6 * k} {G}V{hall}"
    out.append(path(d))
    for s in (-1, 1):
        thin += f"M{cx + s * 8 * k} {G}V{hall}M{cx + s * 9 * k} {G - fh}l{s * 14} {fh}l{s * 14} {-fh}M{cx + s * 12 * k} {G - fh}l{s * 14} {fh}l{s * 14} {-fh}"
    out.append(path(thin, "t"))
    marks = [cx + m * k for m in (-14, -8, -6, 6, 8, 14)]                               # the measures under the ground
    out.append(path(f"M{marks[0]} {G + 20}H{marks[-1]}" + "".join(f"M{x - 4} {G + 24}l8 -8" for x in marks), "t"))
    for a, b, v in zip(marks, marks[1:], (6, 2, 12, 2, 6)):
        out.append(f'<text x="{(a + b) / 2}" y="{G + 42}">{v}</text>')
    for f in range(1, n - 1):
        for s in (-1, 1):
            out.append(person(cx + s * (9.6 + .9 * (f % 3)) * k, G - fh * f, 19, 12 + i)); i += 1
    for x in (-52, -42, -14, 8, 18, 46):
        out.append(person(cx + x, G, 19, 12 + i)); i += 1
    for x in (-74, -64, -30, -20, 6, 34, 44, 78):
        out.append(person(cx + x, hall, 19, 12 + i)); i += 1
    return svg(760, 366, out, 22)


def bakuriani_section():
    """Across the house, 14 units a metre: a roof down to the first floor, and
    all the rooms are under it; only the floors are poured on the spot."""
    G, top, cx, slope, out = 290, 14, 380, .70, [path("M0 290H760", "g")]
    eave = 212
    w = lambda y: (y - top) * slope
    out.append(path(f"M{cx - w(eave) - 14:.1f} {eave + 20}L{cx} {top}L{cx + w(eave) + 14:.1f} {eave + 20}M{cx - w(eave) - 2:.1f} {eave + 20}L{cx} {top + 17}L{cx + w(eave) + 2:.1f} {eave + 20}"))
    levels = (248, 206, 164, 122, 80)
    out.append(path("".join(f"M{cx - s * 0 - (w(y) - 10 if y < 230 else 128):.1f} {y}H{cx + (w(y) - 10 if y < 230 else 128):.1f}v5H{cx - (w(y) - 10 if y < 230 else 128):.1f}z" for s in (1,) for y in levels)))
    out.append(path("M262 290V211M498 290V211M340 290V211M420 290V211", "l"))
    for y in (206, 164, 122):                                                           # the windows: a ridge out, a front down
        for s in (-1, 1):
            hi, lo = y - 36, y - 6
            out.append(path(f"M{cx + s * w(hi):.1f} {hi}H{cx + s * (w(lo) + 4):.1f}L{cx + s * w(lo):.1f} {lo}"))
    i = 0
    for y, xs in ((290, (276, 288, 372, 384, 446, 470)), (248, (282, 324, 358, 398, 452)), (206, (300, 336, 414, 426)), (164, (320, 352, 424)), (122, (348, 404)), (80, (374, 385))):
        for x in xs:
            out.append(person(x, y, 25, i)); i += 1
    return svg(760, 296, out, 4)


def savaneti_wall():
    """A walled town of Kakheti: the wall goes over the hills from tower to
    tower."""
    ground = lambda x: 262 - 40 * math.sin(math.pi * max(0, min(1, (x - 60) / 640))) - 8 * math.sin(x / 58)
    out = []
    for x, w, h in ((150, 58, 26), (214, 46, 24), (300, 64, 32), (384, 52, 26), (452, 62, 28), (532, 50, 24), (596, 44, 22)):
        y = ground(x + w / 2) - 104 - 12 * math.sin(x)
        out.append(path(f"M{x} {ground(x) - 40:.1f}V{y + h:.1f}M{x + w} {ground(x + w) - 40:.1f}V{y + h:.1f}M{x - 6} {y + h:.1f}L{x + w / 2} {y:.1f}L{x + w + 6} {y + h:.1f}Z", "t"))
    towers = (60, 232, 404, 576, 700)
    for n, (a, b) in enumerate(zip(towers, towers[1:])):
        pts, x = [], a
        while x < b:
            pts += [(x, 0), (x + 9, 0), (x + 9, 7), (x + 15, 7)]
            x += 15
        up = lambda x: ground(x) - 46
        out.append('<path class="paper" d="M' + "L".join(f"{x:.1f} {up(x) + v:.1f}" for x, v in pts) + f"L{b} {ground(b):.1f}" + "".join(f"L{x:.1f} {ground(x):.1f}" for x in range(b, a - 1, -8)) + 'Z"/>')
    out.append(path("M0 262L60 262" + "".join(f"L{x} {ground(x):.1f}" for x in range(60, 701, 8)) + "L760 262", "g"))
    for n, x in enumerate(towers):
        y, h = ground(x), 84
        d = f"M{x - 19} {y + 4:.1f}V{y - h:.1f}" + "h6v7h6v-7h6v7h6v-7h6v7" * 1 + f"h2v-7h6V{y + 4:.1f}Q{x} {y + 11:.1f} {x - 19} {y + 4:.1f}Z"
        out.append(wine(d, 3 * n, "f"))
        out.append(f'<path class="hole a" style="--i:{3 * n + 6}" d="M{x - 2} {y - h + 24:.1f}h4v13h-4zM{x - 2} {y - 34:.1f}h4v13h-4z"/>')
    return svg(760, 236, out, 46)


def savaneti_hotel():
    """The new house: three storeys and an attic; the round tower ends in an
    open gallery under a wide roof."""
    G, fl, out = 262, 34, [path("M0 262H760", "g")]
    a, b, top = 214, 706, G - 3 * fl
    out.append(path(f"M{a} {G}V{top}H{b}V{G}M{a} {top}H{b + 12}L{b - 12} {top - 32}H{a}"))
    out.append(path("".join(f"M{a} {G - fl * n}H{b}M{a} {G - fl * n - 11}H{b}" for n in (1, 2)), "t"))
    out.append(path("".join(f"M{x} {G - fl * n}v-24h20v24" for n in range(3) for x in range(a + 26, b - 24, 46)), "t"))
    for x in range(a + 34, b - 50, 92):                                                 # the attic windows
        out.append(f'<path class="paper" d="M{x} {top - 6}V{top - 24}L{x + 15} {top - 32}L{x + 30} {top - 24}V{top - 6}Z"/>')
    x0, x1, up = 128, a, G - 5 * fl
    out.append(wine(f"M{x0} {G}V{up}H{x1}V{G}Z", 2, "f"))
    out.append(wine(f"M{x0 - 16} {up - 26}Q{(x0 + x1) / 2} {up - 18} {x1 + 16} {up - 26}L{(x0 + x1) / 2} {up - 56}Z", 2, "f"))
    out.append(wine("".join(f"M{x} {up}V{up - 24}" for x in (x0 + 4, x0 + 22, (x0 + x1) / 2, x1 - 22, x1 - 4)) + f"M{x0} {up - 9}H{x1}", 2))
    mid = (x0 + x1) / 2
    out.append('<path class="hole a" style="--i:8" d="' + "".join(f"M{mid - 9} {G - fl * n - 27}h18v21h-18z" for n in range(5))
               + "".join(f"M{x0} {G - fl * n - 1.2}H{x1}v2.4H{x0}z" for n in range(1, 5)) + '"/>')
    for x in range(22, 112, 15):                                                        # a row of vines
        out.append(path(f"M{x} 262v-20m-7 5q7 -10 14 0m-15 -8q8 -11 16 0", "t"))
    return svg(760, 236, out, 32)


def marjan_yard(covered):
    """Marjan Plaza across the yard: the hotel, the yard, the old house next
    door. One figure is ten guests: five inside, ten more under the new roof."""
    G, a, b, c, d, hall, fl, out = 300, 12, 190, 490, 616, 62, 42, [path("M0 300H630", "g")]
    top, rnd = G - hall - 4 * fl, random.Random(7)
    out.append(path(f"M{a} {G}V{top}H{b}V{G}M{a} {G - hall}H{b}M46 {G}V{G - hall}M{a - 7} {top}H{b + 7}M{a + 30} {top}V{top - 34}H{b - 30}V{top}"))
    out.append(path("".join(f"M{a} {G - hall - fl * n}H{b}" for n in (1, 2, 3)) + "".join(
        f"M{x} {G - hall - fl * n - 32}h16v21h-16z" for n in range(4) for x in range(a + 21, b - 20, 38)) +
        "".join(f"M{x} {top}v-34" for x in range(a + 51, b - 32, 21)), "t"))
    out.append(path(f"M{c} {G}V136H{d}V{G}M{c - 8} 136L{(c + d) / 2} 102L{d + 8} 136Z"))
    out.append(path("".join(f"M{x} {y}h18v24h-18z" for y in (150, 206, 256)[:1 if covered else 3] for x in (508, 544, 580)) +
                    "".join(f"M{c + 1} {y}h{rnd.choice((5, 8, 11))}" for y in range(144, G, 8)), "t"))
    table = lambda x, y: f"M{x - 10} {y - 11}h20M{x} {y - 11}v11M{x - 5} {y}h10"
    tables, people = [(78, G), (118, G), (158, G)], [(60, G), (97, G), (107, G), (138, G), (174, G)]
    if covered:
        up = G - 20
        out.append(path(f"M322 {G}v-5h12v-5h12v-5h12v-5H{c}"))
        out.append(path(f"M{b} {G - 70}H222V{G - 76}L370 {G - 90}V{G - 84}L{c} {G - 92}V{G - 99}L370 {G - 90}M222 {G - 76}V{G - 70}"))
        out.append(path("".join(f"M{x} {G - 76 - (x - 222) * 14 / 148:.1f}v5" for x in range(240, 370, 18)) + f"M222 {G - 73}L370 {G - 87}M346 {up}v-15H{c - 16}", "t"))
        leaf, y = "", G - 88
        while y < up - 4:
            for x in (c - 4, c - 9):
                w = rnd.uniform(4, 7)
                leaf += f"M{x} {y + rnd.uniform(-1, 1):.1f}q{-w * .7:.1f} -2 {-w:.1f} 3.4q{w * .8:.1f} 1.4 {w:.1f} -3.4z"
            y += 3.6
        out.append(wine(leaf, 12, "f"))
        tables += [(228, G), (268, G), (304, G), (392, up), (440, up)]
        people += [(210, G), (246, G), (254, G), (284, G), (292, G), (319, G), (374, up), (410, up), (422, up), (458, up)]
    out.append(path("".join(table(*p) for p in tables), "t"))
    for i, (x, y) in enumerate(people):
        out.append(person(x, y, 29, i if i < 5 else i + 10))
    return svg(630, 286, out, 24)


def argo_loges():
    """Argo: twelve open boxes round the hall, each looks at the stage."""
    cx, cy, R, r, out = 380, 155, 146, 104, []
    at = lambda q, a: (cx + q * math.cos(a), cy + q * math.sin(a))
    start, step = math.radians(90 + 30), math.radians(300 / 12)                          # the stage lies at the foot
    out.append(f'<circle class="l" cx="{cx}" cy="{cy}" r="{R}"/>')
    for k in range(13):
        a = start + step * k
        (x0, y0), (x1, y1) = at(r - 6, a), at(R, a)
        out.append(path(f"M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}"))
    sx, sy = cx, cy + 108
    out.append(path(f"M{cx - 44} {cy + 134}V{cy + 102}H{cx + 44}V{cy + 134}"))
    out.append("".join(f'<circle class="t" cx="{cx + x}" cy="{cy + y}" r="7"/>' for x, y in ((-46, 20), (-52, -20), (-22, -48), (22, -48), (52, -20), (46, 20), (0, -8), (-20, 28), (20, 28))))
    n = 0
    for k in range(12):
        a = start + step * (k + .5)
        x, y = at(R - 24, a)
        out.append(f'<circle class="t" cx="{at(R - 17, a)[0]:.1f}" cy="{at(R - 17, a)[1]:.1f}" r="6"/>')
        ex, ey = sx + (x - sx) * .07, sy - 8 + (y - sy + 8) * .07
        x, y = at(R - 34, a)
        out.append(wine(f"M{x:.1f} {y:.1f}L{ex:.1f} {ey:.1f}", 14 + n, "w thin"))
        for da in (-.115, .115):
            px, py = at(R - 17, a + da)
            out.append(f'<circle class="p" style="--i:{n}" cx="{px:.1f}" cy="{py:.1f}" r="5"/>')
        n += 1
    return svg(760, 310, out)


def lisi_valley():
    """From the house above the gorge to the mountain with the funicular. The
    sight lines are straight, the rails lie on the slope."""
    rnd, out = random.Random(5), []
    legs = (((250, 90), (330, 100), (380, 190), (480, 224)), ((480, 224), (560, 250), (700, 252), (790, 226)),
            ((790, 226), (880, 196), (930, 90), (1010, 62)), ((1010, 62), (1060, 46), (1120, 52), (1200, 70)))
    bez = lambda p, t: tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(*p))
    line = [(0, 96), (70, 90)] + [bez(p, q / 40) for p in legs for q in range(41)]
    def ground(x):
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            if x0 <= x <= x1 and x1 > x0:
                return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    # the house: a tall front, a lower wing with two balconies towards the view
    out.append(path("M112 90V22H172V90M172 90V34H238V90"))
    out.append(path("M122 28h40v14h-40zM122 49h40v14h-40zM122 70h40v14h-40zM182 40h46v12h-46zM182 58h46v12h-46zM182 76h46v14h-46z", "t"))
    out.append(path("M238 72H256V63M238 54H256V45", "l"))
    out.append(path("M238 34L262 27M246 34V30M254 34V28", "t"))
    x = 474
    while x < 806:                                                                     # the city in the gorge
        w, h = rnd.uniform(12, 24), rnd.uniform(12, 40)
        y = max(ground(x), ground(min(x + w, 830)))
        out.append(path(f"M{x:.1f} {y:.1f}v{-h:.1f}h{w:.1f}v{h:.1f}", "t" if rnd.random() < .5 else "l"))
        x += w + rnd.uniform(1, 5)
    out.append('<path class="hole" d="M' + "L".join(f"{x:.1f} {y:.1f}" for x, y in line) + 'V270H0Z"/>')
    out.append(path("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in line), "g"))
    rails = [x for x in range(858, 998, 5)]
    out.append(path("M" + "L".join(f"{x - 3} {ground(x) - 5:.1f}" for x in rails)))
    out.append(path("".join(f"M{x - 3} {ground(x) - 5:.1f}L{x} {ground(x):.1f}" for x in rails[::2]), "t"))
    out.append('<path class="paper" d="M994 66V40H1046V52L1010 63Z"/>')
    out.append(path("M1078 50L1086 -40L1094 51M1082 6H1090M1080 28H1092"))              # the television mast
    out.append(wine("M266 47L986 44", 6, "w dash"))
    out.append(wine("M264 53L556 206", 9, "w dash"))
    out.append(person(248, 54, 15, 2)); out.append(person(248, 72, 15, 3, robe=True))
    return svg(1200, 302, out, -46)


def argo_ship():
    """A Greek galley from the side: an eye on the bow, oars, one square sail."""
    W, out = 212, []
    ripple = lambda y, h: "M0 %d" % y + "".join(f"q20 {-h if k % 2 else h} 40 0" for k in range(19))
    for k in range(17):                                                                 # the oars
        x = 236 + 19 * k
        out.append(path(f"M{x + 8} 176L{x - 22} 228", "l"))
        out.append(f'<circle class="p" style="--i:{k}" cx="{x + 9}" cy="143" r="4.6"/>')
    out.append(path("M392 152V26M396 152V26M300 40H488", "l"))
    out.append('<path class="paper" d="M304 40H484Q500 84 478 126Q392 140 310 126Q288 84 304 40Z"/>')
    out.append(path("M338 40Q326 84 340 131M366 40Q360 86 368 134M394 40V135M422 40Q430 86 420 134M452 40Q464 84 450 131", "t"))
    out.append(path("M394 26L176 146M394 26L586 146", "t"))
    out.append(wine("M150 96Q168 136 214 150H560Q616 146 628 100Q634 70 606 62Q648 60 650 104Q648 176 588 204H176Q168 200 130 206Q150 188 158 178Q166 140 150 96Z", 2, "f"))
    out.append('<path class="hole a" style="--i:14" d="M176 170Q192 156 210 170Q192 184 176 170ZM232 158H566V161H232Z"/><circle class="f a" style="--i:15" cx="193" cy="170" r="5"/>')
    out.append(path(ripple(W, 7), "g")); out.append(path(ripple(W + 14, 5), "t"))
    return svg(760, 226, out, 12)


def argo_saucer():
    """The restaurant from the side: a round roof over a ring of posts."""
    G, cx, r, out = 212, 350, 244, [path("M0 212H760", "g")]
    at = lambda k: cx + (r - 26) * math.sin(math.radians(-90 + 180 * k / 18))
    out.append(path(f"M{at(0):.1f} {G}V160M{at(18):.1f} {G}V160M{at(0):.1f} {G - 5}H{at(18):.1f}"))
    for k in range(1, 18):
        w = 5 * math.cos(math.radians(-90 + 180 * k / 18))
        out.append(path(f"M{at(k) - w:.1f} {G - 5}V160M{at(k) + w:.1f} {G - 5}V160"))
        out.append(path(f"M{(at(k) + at(k - 1)) / 2:.1f} {G - 5}V160", "t"))
    out.append(wine(f"M{cx - r} 160Q{cx - r - 2} 154 {cx - r + 8} 151Q{cx - 120} 108 {cx - 34} 84H{cx + 34}Q{cx + 120} 108 {cx + r - 8} 151Q{cx + r + 2} 154 {cx + r} 160Q{cx} 172 {cx - r} 160Z", 3, "f"))
    seams = "".join(f"M{cx + 34 * q:.1f} 84Q{cx + 124 * q:.1f} {110 + 5 * (1 - q * q):.1f} {cx + (r - 6) * q:.1f} {152 + 13 * (1 - q * q):.1f}" for q in (-.85, -.68, -.5, -.3, -.1, .1, .3, .5, .68, .85))
    out.append(f'<path class="a" style="--i:9;stroke:var(--paper);stroke-width:1" d="{seams}"/>')
    out.append(path(f"M{cx - 30} 84V74H{cx + 30}V84"))
    out.append('<path class="paper" d="M560 212V104L748 150V212Z"/>')                    # the glass entrance and its ship
    out.append(path("M546 98L756 149V158L546 107Z")); out.append(path("M607 212V122M654 212V134M701 212V145", "t"))
    out.append(wine("M664 122Q676 126 684 134Q704 146 726 145Q742 142 738 124Q750 138 742 156L672 139Q664 138 654 139Q664 134 664 122Z", 11, "f"))
    out.append('<path class="hole a" style="--i:13" d="M668 133Q673 129 678 134Q673 137 668 133Z"/>')
    for n, x in enumerate((26, 40, 632, 668, 680)):
        out.append(person(x, G, 25, 6 + n))
    return svg(760, 226, out, 12)


def dome_reason(bell):
    """Why a bell: stairs lead up to the ground floor on one side and down to
    the cellar on the other. A cylinder leaves them in the open."""
    G, cx, half, out = 250, 380, 128, []
    y, floor, deep = G - 84, G - 28, G + 36
    out.append(path(f"M0 {G}H{cx - half - 66}M{cx + half + 66} {G}H760", "g"))
    out.append(path(f"M{cx - half} {deep}V{y}H{cx + half}V{deep}ZM{cx - half} {floor}H{cx + half}"))
    out.append(path(f"M{cx - half - 66} {G}" + "".join(f"v-{28 / 6:.2f}h11" for _ in range(6))))           # up
    out.append(path(f"M{cx + half + 66} {G}" + "".join(f"v{36 / 6:.0f}h-11" for _ in range(6))))           # down
    out.append(path(f"M{cx - half - 66} {G}H{cx - half}M{cx - half} {G}V{floor}", "t"))
    lo = y + 6
    if bell:
        side = lambda s: [(cx + s * w, lo + 14 - h) for w, h in DOME]
        foot = [(w, h) for w, h in DOME if h <= 54]
        out.append('<path class="paper" d="M' + "L".join(f"{x} {v}" for x, v in side(-1) + side(1)[::-1]) + f'L{cx + half} {y}H{cx - half}Z"/>')
        for q in (-.75, -.5, -.25, 0, .25, .5, .75):
            out.append(path("M" + "L".join(f"{cx + w * q:.1f} {min(y, lo + 14 - h):.1f}" for w, h in DOME[:-1]), "t"))
        for w, h in DOME[2:-2]:
            out.append(path(f"M{cx - w} {lo + 14 - h}H{cx + w}", "t"))
        for n, s in enumerate((-1, 1)):                                                 # what hangs over the stairs
            out.append(wine("M" + "L".join(f"{cx + s * w} {lo + 14 - h}" for w, h in foot) + f"L{cx + s * half} {y}Z", 2 + 2 * n, "f"))
    else:
        w, h = 116, 140
        out.append(path(f"M{cx - w} {y}V{y - h}H{cx + w}V{y}"))
        out.append(path("".join(f"M{cx + w * math.sin(math.radians(t)):.1f} {y}V{y - h}" for t in range(-75, 76, 15))
                        + "".join(f"M{cx - w} {y - h * k / 6:.1f}H{cx + w}" for k in range(1, 6)), "t"))
    out.append(person(cx - half - 27.5, G - 28 / 6 * 4, 38, 6))
    out.append(person(cx + half + 38.5, G + 18, 38, 8, robe=True))
    return svg(760, 292, out, 2)


def quad(p, q, r, s, cols, rows, gap=.06):
    """Panes in the four-sided face p q r s (p to q along the top)."""
    at = lambda u, v: [(1 - v) * ((1 - u) * p[k] + u * q[k]) + v * ((1 - u) * s[k] + u * r[k]) for k in (0, 1)]
    d = ""
    for i in range(cols):
        for j in range(rows):
            u0, u1, v0, v1 = (i + gap) / cols, (i + 1 - gap) / cols, (j + gap) / rows, (j + 1 - gap) / rows
            d += "M" + "L".join("%.1f %.1f" % tuple(at(u, v)) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))) + "Z"
    return d


def aleksidze_berg():
    """An iceberg with the outline of the house, most of it under the water."""
    G = 262
    out = [path(f"M0 {G}H150M604 {G}H760", "g")]
    out.append(path(f"M186 {G}L204 176L236 118L262 44L330 58L470 98L574 190L586 {G}"))
    out.append(wine("M262 44L330 58L470 98L574 190L478 176L384 156L322 104Z", 0, "f"))
    out.append(path(f"M384 156L372 208L392 {G}M478 176L496 {G}M262 44L278 128L236 118M278 128L300 196L372 208M300 196L286 {G}M204 176L248 206L300 196M248 206L240 {G}", "t"))
    out.append(path(f"M150 {G}H604", "t"))
    out.append(path(f"M186 {G}L142 292L176 344L262 378L352 398L470 384L588 340L626 296L586 {G}M262 378L300 318L286 {G}M300 318L430 330L470 384M430 330L496 {G}M176 344L300 318M588 340L430 330", "t"))
    out.append(path("M20 286H86M52 304H104M664 284H736M650 306H700", "t"))
    return svg(760, 372, out, 30)


def aleksidze_house():
    """The house from its end wall, as in the second photograph."""
    G = 262
    at = lambda p, q, k: (p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)
    ridge, far, knee, end = (262, 44), (470, 98), (384, 156), (574, 184)
    out = [path(f"M0 {G}H760", "g")]
    out.append(f'<path class="paper" d="M196 {G}V96L262 44L384 156V{G}Z"/>')
    out.append(f'<path class="paper" d="M384 {G}V156L574 184V{G}Z"/>')
    floors = "".join(f"M196 {y}H{min(384, 262 + (y - 44) * 122 / 112):.1f}" for y in range(114, G, 21))
    out.append(path(floors + "M262 44V262M322 100V262", "t"))
    out.append(path("".join(f"M196 {y}H172V{y - 9}H196" for y in range(114, G, 21))))             # balconies of the end wall
    front = ""
    for k in range(1, 5):
        a, b = 156 + (G - 156) * k / 5, 184 + (G - 184) * k / 5
        front += f"M384 {a:.1f}L574 {b:.1f}"
    for k in range(1, 6):
        x, y = at(knee, end, k / 6)
        front += f"M{x:.1f} {y:.1f}V{G}"
    out.append(path(front, "t"))
    out.append(wine(quad(ridge, far, end, knee, 6, 5), 0, "f"))
    out.append(path("M262 44L470 98L574 184"))
    out += [person(x, G, 15, 8 + n) for n, x in enumerate((112, 124, 616, 652))]
    return svg(760, 372, out, 30, below=.165)


def tornado_core():
    """The tower cut open: a courtyard up to the tenth floor, rooms above it."""
    G, cx, R, fh, n, low, out = 330, 240, 74, 14, 20, 26, []
    base = G - 2 * low + 6
    y = lambda f: base - fh * f
    r = lambda f: R * (.94 + .10 * math.sin(math.pi * (.15 + .75 * f / n)))
    out.append(path(f"M0 {G}H480", "g"))
    folds = [(-196, 0), (-150, -40), (-112, -20), (-R, -46)]
    for s in (-1, 1):
        out.append(path("M" + "L".join(f"{cx - s * x:.0f} {G + v}" for x, v in folds)))
        out.append(path(f"M{cx + s * 150} {G - 24}H{cx + s * 30}", "t"))
    out.append(path("M" + "L".join(f"{cx - r(f):.1f} {y(f)}" for f in range(n + 1)) + "L" + "L".join(f"{cx + r(f):.1f} {y(f)}" for f in range(n, -1, -1))))
    d = "".join(f"M{cx + s * (r(f) + 5):.1f} {y(f)}H{cx + s * 30}" for f in range(0, 10) for s in (-1, 1))
    d += "".join(f"M{cx - r(f) - 5:.1f} {y(f)}H{cx + r(f) + 5:.1f}" for f in range(10, n))
    out.append(path(d, "t"))
    out.append(path("".join(f"M{cx + x} {y(f)}V{y(f + 1)}" for f in range(10, n) for x in (-34, 0, 34)), "t"))
    out.append(wine(f"M{cx - 30} {G}V{y(10)}H{cx + 30}V{G}", 1))
    out.append(path(f"M{cx - 26} {y(n)}V{y(n) - 10}M{cx + 26} {y(n)}V{y(n) - 10}M{cx - 40} {y(n) - 10}H{cx + 40}"))
    i = 4
    for x in (-19, -8, 6, 16):
        out.append(person(cx + x, G, 12, i)); i += 1
    for f, x in ((1, -52), (3, 50), (4, -46), (6, 56), (7, -54), (9, 46), (10, -16), (11, 18), (12, -52), (13, 54), (14, -14), (15, 20), (16, 50), (17, -50), (18, 14), (19, -18)):
        out.append(person(cx + x, y(f), 10.5, i)); i += 1
    for x in (-126, -96, 88, 118):
        out.append(person(cx + x, G, 12, i)); i += 1
    return svg(480, 346, out, -12)


def fees():
    """A long house of ten bays, the price of a design: the wine one is the
    sketch, three times three are the rest of the work in three payments."""
    G, w, top, gap, out, i = 236, 60, 92, 16, [path("M0 236H760", "g")], 0
    x, groups = 56, []
    for n, bays in enumerate((1, 3, 3, 3)):
        a, b = x, x + w * bays
        groups.append((a, b, bays))
        roof = f"M{a - 6} {top}L{(a + b) / 2} {top - 16 - 10 * bays}L{b + 6} {top}Z"
        cells = [(a + w * k, G - 48 * (f + 1)) for k in range(bays) for f in range(3)]
        if not n:
            out += [wine(f"M{a} {G}V{top}H{b}V{G}Z", 0, "f"), wine(roof, 0, "f"),
                    '<path class="hole a" style="--i:3" d="' + "".join(f"M{c + 20} {r + 12}h20v24h-20z" for c, r in cells) + '"/>']
        else:
            out += [path(f"M{a} {G}V{top}H{b}V{G}"), path(roof), path("".join(f"M{a} {G - 48 * f}H{b}" for f in (1, 2)), "t"),
                    path("".join(f"M{c + 20} {r + 12}h20v24h-20z" for c, r in cells), "t")]
        x = b + gap
    out.append(path("".join(f"M{a} {G + 20}H{b}M{a - 4} {G + 24}l8 -8M{b - 4} {G + 24}l8 -8" for a, b, _ in groups), "t"))
    out += [f'<text x="{(a + b) / 2}" y="{G + 42}">{n}</text>' for a, b, n in groups]
    out += [person(x, G, 22, 5 + k) for k, x in enumerate((22, 36, 726, 742))]
    return svg(760, 256, out, 30)


def aragveli_floors(names):
    """The two joined towers from the avenue, 3.4 units a metre: shops, five floors
    of cars and two below the ground, three of offices, homes up to the glass roofs.
    names: homes, offices, parking, shops, in the language of the page."""
    G, k, xm, r = 442, 3.4, 380, 129                                                   # r: a tower across, 38 metres
    x0, x1, out = xm - r, xm + r, [path("M0 442H760", "g")]
    top = lambda d: 99 + 17 * min(1, (abs(d) / r) ** .5 * .97)                         # the slanting roofs, highest outside
    Y = lambda m: G - m * k
    level = lambda n: 6.6 + 3.3 * (n - 2)                                              # the floor of storey n >= 2, in metres
    edge = sorted({s * d for s in (-1, 1) for d in (*range(0, 20, 2), *range(20, r, 8), r)})
    out.append(path(f"M{x0} {G}V" + f"{Y(top(r)):.1f}" + "".join(f"L{xm + d} {Y(top(d)):.1f}" for d in edge) + f"V{G}"))
    for s in (-1, 1):                                                                  # the shafts of the lifts
        a, b = .34 * r, .66 * r
        out.append(path(f"M{xm + s * a:.1f} {Y(top(a)):.1f}V{Y(117.5):.1f}L{xm + s * b:.1f} {Y(120):.1f}V{Y(top(b)):.1f}"))
    d = ""
    for n in range(2, 35):
        y = level(n)
        gap = next((g for g in range(r + 1) if top(g) > y + 1), r) if y >= 96 else 0    # above, each tower on its own
        d += f"M{x0} {Y(y):.1f}H{xm - gap}M{xm + gap} {Y(y):.1f}H{x1}" if gap else f"M{x0} {Y(y):.1f}H{x1}"
    out.append(path(d, "t"))
    out.append(path(f"M{x0} {G}V{G + 22}H{x1}V{G}M{x0} {G + 11}H{x1}", "t"))
    deep, turns = 22, 8 * 24                                                           # the ramp: one turn a level, two past the tall shops
    ramp = [f"{xm - 66 + 24 * math.cos(q * math.tau / 24):.1f} {G + deep - (deep + level(6) * k) * q / turns:.1f}" for q in range(turns + 1)]
    out.append(wine("M" + "L".join(ramp), 2, "w thin"))
    bands = [(level(10), 116), (level(7), level(10)), (level(2), level(7)), (0, level(2))]
    for name, floors, (a, b) in zip(names, ("10–34", "7–9", "2–6", "1"), bands):
        y = (Y(a) + Y(b)) / 2 + 5
        out.append(path("".join(f"M{x} {Y(a) - 2:.1f}V{Y(b) + 2:.1f}" for x in (x0 - 12, x1 + 12))))
        out.append(f'<text x="{x0 - 26}" y="{y:.1f}" style="text-anchor:end">{floors}</text><text x="{x1 + 26}" y="{y:.1f}" style="text-anchor:start">{name}</text>')
    out += [person(x, G, 10, 4 + n) for n, x in enumerate((38, 48, 96, 684, 694, 734))]
    return svg(760, 440, out, 28)


FLOORS = {"en": ("Homes", "Offices", "Parking", "Shops"), "ka": ("საცხოვრებელი", "ოფისები", "პარკინგი", "მაღაზიები"),
          "ru": ("Жильё", "Офисы", "Паркинг", "Магазины")}


STEPS = 5


def way(step=None):
    """The page "How we work": the house on Aleksidze Street grows in section,
    from its empty plot to the people on its floors. Every part names the steps
    it is seen in; what a step adds is wine, and ink from the next one on.
    step: only that one, for phones; without it all of them, for the sheet that
    stays in sight while the text goes by (site.js turns it)."""
    G, F, L, R, A = 420, 26, 330, 507, 128                   # ground, a storey, our walls, the far side of the street
    TOP, KNEE, run = G - 12 * F, G - 5 * F, 7 * F / 1.75     # the corner that was cut off
    ridge, parts = L + run, []
    hand = random.Random(7)

    def part(steps, *body):
        if step is None or step in steps:
            parts.append(f'<g class="{" ".join(f"s{n}" for n in steps)}">{"".join(body)}</g>')

    def line(d, i=0):                                         # drawn while one looks
        return f'<path class="w a q" pathLength="1" style="--i:{i}" d="{d}"/>'

    def stroke(x0, y0, x1, y1, i):                            # by hand: past the corner, and twice
        d = ""
        for _ in range(2):
            (a, b, c, e), over = (hand.uniform(-2.6, 2.6) for _ in range(4)), hand.uniform(8, 17)
            n = math.hypot(x1 - x0, y1 - y0)
            ux, uy = (x1 - x0) / n * over, (y1 - y0) / n * over
            d += (f"M{x0 - ux + a:.1f} {y0 - uy + b:.1f}Q{(x0 + x1) / 2 + 2 * c:.1f} {(y0 + y1) / 2 + 2 * a:.1f} "
                  f"{x1 + ux + c:.1f} {y1 + uy + e:.1f}")
        return line(d, i)

    every = (1, 2, 3, 4, 5)
    # the street and the house opposite, nine storeys
    part(every, path(f"M0 {G}H640", "g"), path(f"M0 {G - 9 * F}H{A}V{G}"),
         path("".join(f"M0 {G - F * n}H{A}" for n in range(1, 9)), "t"))
    # 1: the plot, two people talking about it, its width
    part((1,), line(f"M{L} {G}V{G - 74}M{R} {G}V{G - 74}"),
         f'<path class="w dash a" style="--i:8" d="M{L} {G - 74}H{R}"/>',
         f'<path class="f a" style="--i:4" d="M{L} {G - 74}l22 7l-22 7ZM{R} {G - 74}l22 7l-22 7Z"/>',
         person(392, G, 34, 6), person(424, G, 34, 9),
         path(f"M470 {G}V{G - 26}M470 {G - 14}l-8 -9M470 {G - 18}l8 -9", "t"))
    # 2: the whole volume, sketched, with the corner already cut off
    slope = (KNEE - TOP) / run
    left = lambda y: L if y >= KNEE else L + (KNEE - y) / slope
    part((2,), stroke(L, G, L, KNEE, 0), stroke(L, KNEE, ridge, TOP, 4), stroke(ridge, TOP, R, TOP, 9), stroke(R, TOP, R, G, 12),
         line("".join(f"M{left(G - F * n) + 8 + hand.uniform(-5, 5):.1f} {G - F * n + hand.uniform(-2, 2):.1f}"
                      f"L{R - 8 + hand.uniform(-7, 5):.1f} {G - F * n + hand.uniform(-2, 2):.1f}" for n in range(2, 12, 2)), 18),
         person(250, G, 17, 30), person(262, G, 17, 32))
    # 3: everything the city and the builders have to know
    house = f"M{L} {G}V{KNEE}L{ridge:.1f} {TOP}H{R}V{G}"
    slabs = "".join(f"M{left(G - F * n):.1f} {G - F * n}H{R}" for n in range(1, 12))
    cols = "".join(f"M{x} {G + 24}V{KNEE - (x - L) * slope if x < ridge else TOP:.1f}" for x in (389, 448))
    below = f"M{L} {G}V{G + 24}H{R}V{G}"
    part((3, 4, 5), path(house), path(slabs + cols, "t"), path(below))
    ticks = "".join(f"M{R + 34} {G - F * n}h8" for n in range(13))
    part((3,), line(f"M{R + 38} {G}V{TOP}" + ticks, 4),
         line(f"M{L} {G + 44}H{R}" + "".join(f"M{x} {G + 40}v8" for x in (L, 389, 448, R)), 12),
         line("".join(f"M{x} {TOP - 8}V{TOP - 34}" for x in (L, 389, 448, R)), 18),
         f'<g class="a" style="--i:22">' + "".join(f'<circle class="w" cx="{x}" cy="{TOP - 44}" r="10"/>' for x in (L, 389, 448, R)) + "</g>",
         line("".join(f"M{452 + 8 * (n % 2)} {G - F * n}l{38 - 16 * (n % 2)} {-F}" for n in range(0, 11)), 26))
    # 4: the permit. The rule wants light on the far pavement: that is why the corner is cut
    foot = L - (G - KNEE) / slope                             # where the light along the cut meets the street
    rays = ""
    for k, x in enumerate((foot - 44, foot - 22, foot)):
        x1, y1 = x + (G - 62) / slope, 62
        a = math.atan2(G - y1, x - x1)
        rays += arrow([(x1, y1), (x, G - 2)], 14 + 5 * k, 9)
    part((4,), f'<path class="t dash" d="M{L} {KNEE}V{TOP}H{ridge:.1f}"/>',
         line(f"M{L} {KNEE}L{ridge:.1f} {TOP}", 2).replace("w a q", "w b a q"), rays,
         f'<circle class="f a" style="--i:10" cx="{foot - 22 + (G - 62) / slope + 17:.1f}" cy="36" r="15"/>',
         person(foot - 30, G, 17, 30), person(foot - 4, G, 17, 32))
    # 5: the crane lifts the last slab, then people are at home
    M = 570
    mast = f"M{M} {G}V44M{M + 12} {G}V44" + "".join(f"M{M + 12 * (n % 2)} {G - 16 * n}L{M + 12 * ((n + 1) % 2)} {G - 16 * (n + 1)}" for n in range(23))
    part((5,), path(mast, "t"), path(f"M{M - 180} 44H{M + 52}M{M - 180} 44L{M + 6} 20L{M + 52} 44M{M + 38} 44v16h14v-16"),
         path(f"M{M - 130} 44V76", "t"), line(f"M{M - 160} 84H{M - 100}M{M - 130} 74L{M - 156} 84M{M - 130} 74L{M - 104} 84", 0),
         *(person(x, G - F * n, 17, 8 + 3 * k) for k, (x, n) in enumerate(((352, 0), (430, 1), (365, 2), (480, 3), (410, 5), (400, 7), (470, 8), (440, 10), (486, 12), (466, 12)))),
         person(214, G, 17, 40), person(240, G, 17, 42))
    kind = f' class="one-step" data-step="{step}"' if step else ' data-step="1"'
    y0 = {1: 150, 2: 60}.get(step, 0)                         # no empty sky above a low drawing
    return (f'<svg viewBox="0 {y0} 640 {480 - y0 - (30 if y0 else 0)}"{kind} aria-hidden="true" focusable="false">{"".join(parts)}</svg>')


def moving(name, h, y0=0, near=1.5, body=()):
    """A sheet for moves.js to draw on."""
    return svg(1200, h, body, y0, near).replace("<svg ", f'<svg data-moves="{name}" ', 1)


DRAWINGS = {
    "allergy-immunology-polyclinic-tbilisi-georgia": {"air": polyclinic_air},
    "condominium-on-aleksidze-str-tbilisi-georgia": {"sun": lambda: moving("sun", 392), "screen": aleksidze_screen,
                                                      "iceberg": aleksidze_berg, "house": aleksidze_house},
    "cgc-office-in-rustavi-georgia": {"protest": cgc_protest, "sides": cgc_sides},
    "cgc-office-renovation": {"dome": dome_sheet, "cylinder": lambda: dome_reason(False), "bell": lambda: dome_reason(True)},
    "iraki-embassy-tbilisi-project": {"gardens": embassy, "bull": lambda: moving("bull", 372, 12)},
    # Tornado's page is made in sagarejo-house since 28 December 2026 and keeps its copy of tornado_turn()
    "hotel-wave-project": {"section": wave_section},
    "hotel-project-in-bakuriani": {"section": bakuriani_section},
    "hotel-savaneti-in-ikalto-georgia": {"wall": savaneti_wall, "hotel": savaneti_hotel},
    "marjan-plaza-hotel-interior-in-tbilisi": {"yard-before": lambda: marjan_yard(False), "yard-after": lambda: marjan_yard(True)},
    "restaurant-argo-in-zugdidi": {"ship": argo_ship, "saucer": argo_saucer, "rooms": argo_rooms, "loges": argo_loges},
    "cafe-project-at-eliava-str-in-tbilisi-georgia": {"market": cafe_market},
    "villa-at-lisi-lake-tbilisi": {"valley": lisi_valley},
}


if __name__ == "__main__":
    for slug, drawings in DRAWINGS.items():
        if not os.path.isdir(os.path.join(HERE, "content", "projects", slug)):
            continue                                            # in the archive now
        for name, draw in drawings.items():
            with open(os.path.join(HERE, "content", "projects", slug, name + ".svg"), "w") as f:
                f.write(draw())
            print(slug, name)
    with open(os.path.join(HERE, "content", "architect-fees", "fees.svg"), "w") as f:
        f.write(fees())
    for lang, names in FLOORS.items():
        with open(os.path.join(HERE, "content", "apartment-building-design", f"floors-{lang}.svg"), "w") as f:
            f.write(aragveli_floors(names))
