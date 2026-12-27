#!/usr/bin/env python3
"""Draws the plan of the page "not found": a house whose rooms read 4 0 4.

Run `python3 plan404.py` after a change of shape: it writes content/404/plan.svg,
which build.py puts into 404.html together with plan.css and plan.js beside it.

Units are free; one digit is 800 high. Walls are lines with gaps, so that every
opening is a true hole and the pen can draw each piece from end to end.
"""
import math
import os
import random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "content", "404", "plan.svg")
W = 130                                  # a room from wall line to wall line
WALL, THIN = 13, 7
TOP, BAR, BAR2, LOW = 0, 505, 505 + W, 800
CX, CY, RX, RY = 757, 400, 225, 400      # the round house in the middle
SLOPE = 340            # how far the slanted room of a 4 reaches out


def ring(a, k=0.0):
    """a point of the round house: angle in degrees (0 = east, 90 = south); k = 0 outer wall, 1 inner"""
    a = math.radians(a)
    return CX + (RX - W * k) * math.cos(a), CY + (RY - W * k) * math.sin(a)


def side(y, k=0.0):
    """the angle at which the round wall passes this height, on the right"""
    return math.degrees(math.asin((y - CY) / (RY - W * k)))


# ------------------------------------------------------------ lines and gaps

def length(p):
    return sum(math.dist(a, b) for a, b in zip(p, p[1:]))


def cut(p, s, e):
    """the part of a line between two distances from its start"""
    out, run = [], 0.0
    for a, b in zip(p, p[1:]):
        d = math.dist(a, b)
        if d == 0:
            continue
        lo, hi = max(s, run), min(e, run + d)
        if hi > lo + 1e-6:
            at = lambda t: (a[0] + (b[0] - a[0]) * (t - run) / d, a[1] + (b[1] - a[1]) * (t - run) / d)
            if not out:
                out.append(at(lo))
            out.append(at(hi))
        run += d
    return out


def beside(p, off):
    """a line parallel to a short piece of wall"""
    out = []
    for i, q in enumerate(p):
        a, b = p[max(i - 1, 0)], p[min(i + 1, len(p) - 1)]
        d = math.dist(a, b) or 1
        out.append((q[0] - (b[1] - a[1]) / d * off, q[1] + (b[0] - a[0]) / d * off))
    return out


def num(v):
    s = f"{v:.1f}".rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def d(p, close=False):
    return "M" + "L".join(f"{num(x)} {num(y)}" for x, y in p) + ("Z" if close else "")


walls, thin, glass, faces, doors, stuff, green = [], [], [], [], [], [], []


def wall(p, holes=(), into=walls, t=WALL):
    """holes: (middle, width, kind) with the middle as a distance from the start of the line;
    kind: 'w' window, 'o' open passage, 'dl' / 'dr' door whose leaf stands to the left / right"""
    at = 0.0
    for mid, w, kind in sorted(holes):
        s, e = mid - w / 2, mid + w / 2
        if s > at:
            into.append(d(cut(p, at, s)))
        at, hole = e, cut(p, s, e)
        if kind == "w":
            glass.append(d(hole))
            faces.append(d(beside(hole, t / 2 - 1)) + d(beside(hole, 1 - t / 2)))
        elif kind[0] == "d":
            a, b = hole[0], hole[-1]
            sgn = 1 if kind == "dl" else -1
            n = beside([a, b], sgn * w)[0]
            doors.append(f"{d([a, n])}A{num(w)} {num(w)} 0 0 {0 if sgn > 0 else 1} {num(b[0])} {num(b[1])}")
    if at < length(p) - 1e-6:
        into.append(d(cut(p, at, length(p))))


def on(p, i, share=.5):
    """a distance along the line: this share of its i-th side"""
    return length(p[:i + 1]) + math.dist(p[i], p[i + 1]) * share


# ------------------------------------------------------------ the two fours

def four(x):
    """corners of a 4 whose slanted room starts at x: outline and courtyard"""
    l, r = x + SLOPE, x + SLOPE + W
    n = math.hypot(SLOPE, BAR)
    ux, uy = SLOPE / n, -BAR / n                     # up along the slanted wall
    ix, iy = x - uy * W, BAR + ux * W                # its inner face
    foot = (ix + ux * (iy - BAR) / -uy, BAR)
    head = (l, iy + uy * (l - ix) / ux)
    return l, r, [foot, head, (l, BAR), foot]


jl = CX - RX * math.cos(math.radians(side(BAR))), CX - RX * math.cos(math.radians(side(BAR2)))
jr = CX + RX * math.cos(math.radians(side(BAR))), CX + RX * math.cos(math.radians(side(BAR2)))

L1, R1, yard1 = four(0)
one = [(jl[0], BAR), (R1, BAR), (R1, TOP), (L1, TOP), (0, BAR), (0, BAR2), (L1, BAR2), (L1, LOW), (R1, LOW),
       (R1, BAR2), (jl[1], BAR2)]
wall(one, [(on(one, 1, .26), 120, "w"), (on(one, 1, .72), 120, "w"), (on(one, 3, .3), 130, "w"), (on(one, 3, .68), 130, "w"),
           (on(one, 4), 70, "w"), (on(one, 5, .5), 170, "w"), (on(one, 7), 66, "dl")])
wall(yard1, [(on(yard1, 0, .42), 120, "w"), (on(yard1, 1, .58), 120, "w"), (on(yard1, 2, .42), 90, "w")])

L3, R3, yard3 = four(jr[0])
END = R3 + 80
three = [(jr[0], BAR), (L3, TOP), (R3, TOP), (R3, BAR), (END, BAR), (END, BAR2), (R3, BAR2), (R3, LOW), (L3, LOW),
         (L3, BAR2), (jr[1], BAR2)]
wall(three, [(on(three, 0, .32), 130, "w"), (on(three, 0, .7), 130, "w"), (on(three, 2, .3), 110, "w"), (on(three, 2, .74), 110, "w"),
             (on(three, 4), 66, "dl"), (on(three, 7, .5), 50, "w"), (on(three, 9, .45), 170, "w")])
wall(yard3, [(on(yard3, 0, .42), 120, "w"), (on(yard3, 1, .58), 120, "w"), (on(yard3, 2, .42), 90, "w")])

# ------------------------------------------------------------ the nought

MID = (BAR + BAR2) / 2
east, west = side(MID), 180 - side(MID)
turn = [ring(a) for a in range(-90, 271, 3)]


def along(a):                       # distance from the top of the round wall to an angle (clockwise)
    return length([ring(t) for t in range(-90, int(a) + 1, 3)] + [ring(a)])


wall(turn, [(along(east), 66, "o"), (along(west), 66, "o")] + [(along(a), 120, "w") for a in (-62, -28, 6, 56, 90, 124, 174, 208, 242)])
core = [ring(a, 1) for a in range(-90, 271, 5)]
n = length(core)
wall(core, [(n * (i + .5) / 9, n / 9 - 26, "w") for i in range(9)])

# thin walls between rooms, each with a way through
wall([(L1, 430), (R1, 430)], [(52, 60, "o")], thin, THIN)
wall([(L1, 690), (R1, 690)], [(65, 60, "o")], thin, THIN)
wall([(L3, 430), (R3, 430)], [(52, 60, "o")], thin, THIN)
wall([(L3, 676), (R3, 676)], [(42, 54, "dr")], thin, THIN)
for a in (-128, -30):
    wall([ring(a), ring(a, 1)], [(62, 62, "o")], thin, THIN)

# ------------------------------------------------------------ what stands in the rooms


def box(x, y, w, h):
    return d([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], True)


def disc(x, y, r):
    return f"M{num(x - r)} {num(y)}a{num(r)} {num(r)} 0 1 0 {num(2 * r)} 0a{num(r)} {num(r)} 0 1 0 {num(-2 * r)} 0"


# 1, the workshop: drawing tables, a plan chest under the end window, shelves along the slanted wall
for y in (36, 150, 264):
    stuff.append(box(R1 - 44, y, 34, 92) + f"M{num(R1 - 48)} {y + 34}a13 13 0 0 0 0 26")
stuff.append(box(10, BAR + 18, 26, W - 36) + d([(10, BAR + 49), (36, BAR + 49)]) + d([(10, BAR + 81), (36, BAR + 81)]))
s0, s1 = beside([(L1, TOP), (0, BAR)], -11), beside([(L1, TOP), (0, BAR)], -31)
for k in (.17, .33, .49, .65):
    q = lambda p, t: (p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t)
    c = [q(s0, k), q(s0, k + .14), q(s1, k + .14), q(s1, k)]
    stuff.append(d(c, True) + d([c[0], c[2]]) + d([c[1], c[3]]))
stuff.append(box(L1 + 34, LOW - 44, 62, 28))

# 2, the round house: a stair that turns with the wall, a long bench, two round tables
stuff.append(d([ring(a, .5) for a in range(-122, -57, 4)]) + "".join(d([ring(a, .5), ring(a, .95)]) for a in range(-122, -57, 6))
             + d([ring(a, .72) for a in range(-120, -63, 4)]) + d([ring(-70, .8), ring(-63.5, .72), ring(-70, .64)]))
bench = [ring(a, .08) for a in range(56, 125, 4)]
stuff.append(d(bench + [ring(a, .26) for a in range(124, 55, -4)], True)
             + "".join(d([ring(a, .08), ring(a, .26)]) for a in (73, 90, 107)))
stuff.append(disc(*ring(77, .43), 13) + disc(*ring(103, .43), 13))

# 3, where one talks: the long table, a kitchen, and the room nobody looks into first
x0 = L3 - 236
stuff.append(box(x0, BAR2 - 46, 190, 34))
stuff.append("".join(f"M{num(x0 + 18 + i * 44)} {BAR2 - 50}a11 11 0 0 1 22 0" for i in range(4)))
stuff.append(box(R3 - 42, 12, 32, 330) + disc(R3 - 32, 60, 5) + disc(R3 - 20, 60, 5) + disc(R3 - 32, 78, 5) + disc(R3 - 20, 78, 5)
             + box(R3 - 36, 150, 20, 34) + disc(R3 - 26, 167, 2) + d([(R3 - 42, 110), (R3 - 10, 110)]) + d([(R3 - 42, 260), (R3 - 10, 260)]))
stuff.append(box(R3 - 48, LOW - 24, 32, 13) + f"M{num(R3 - 45)} {LOW - 24}v-13a13 17 0 0 1 26 0v13" + box(L3 + 11, LOW - 52, 22, 32)
             + disc(L3 + 23, LOW - 36, 7))


def tree(x, y, r, seed):
    rnd, m = random.Random(seed), 9
    pts = [(x + r * math.cos(6.283 * i / m + .3) * rnd.uniform(.93, 1.05), y + r * math.sin(6.283 * i / m + .3) * rnd.uniform(.93, 1.05))
           for i in range(m)]
    k = num(r * .42)
    s = d(pts[:1]) + "".join(f"A{k} {k} 0 0 1 {num(px)} {num(py)}" for px, py in pts[1:] + pts[:1])
    for i in range(6):
        a = 6.283 * i / 6 + rnd.uniform(-.25, .25)
        s += d([(x + 3 * math.cos(a), y + 3 * math.sin(a)), (x + r * .7 * math.cos(a), y + r * .7 * math.sin(a))])
    return s


for yard, seed in ((yard1, 3), (yard3, 8)):        # in the middle of the largest circle that fits the courtyard
    p, q, r = yard[:3]
    a, b, c = math.dist(q, r), math.dist(p, r), math.dist(p, q)
    x, y = ((a * p[i] + b * q[i] + c * r[i]) / (a + b + c) for i in (0, 1))
    green.append(tree(x, y, abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / (a + b + c) - 20, seed))
green.append(tree(CX - 6, CY - 128, 58, 5))
pool = lambda k: f"M{num(CX - 50 * k)} {CY + 82}a{num(50 * k)} {num(118 * k)} 0 1 0 {num(100 * k)} 0a{num(50 * k)} {num(118 * k)} 0 1 0 {num(-100 * k)} 0"
green.append(pool(1) + pool(.86) + "".join(f"M{num(CX - 18 + s)} {y}q9 -7 18 0t18 0" for s, y in ((-4, CY + 40), (6, CY + 84), (-8, CY + 128))))

# ------------------------------------------------------------ dimensions and room numbers

DIM = LOW + 62
marks = [0, (jl[0] + jl[1]) / 2, (jr[0] + jr[1]) / 2, END]
dims = d([(-16, DIM), (END + 16, DIM)]) + "".join(d([(x, LOW + 26), (x, DIM + 12)]) + d([(x - 9, DIM + 9), (x + 9, DIM - 9)]) for x in marks)
says = "".join(f'<text x="{num((a + b) / 2)}" y="{DIM - 12}">{w}</text>' for a, b, w in zip(marks, marks[1:], ("4.00", "0.00", "4.00")))
tags = [((132, 112), (212, 226)), ((538, 74), (628, 176)), ((L3 - 208, 112), (L3 - 126, 226))]

# ------------------------------------------------------------ the way of someone who looks into every room

way = [(L1 + 65, LOW + 96), (L1 + 65, 690), (L1 + 52, 640), (L1 + 50, 430), (L1 + 48, 120), (L1 + 34, 62), (L1 - 14, 92)]
way += [(118, 470), (86, 546), (130, 574), (L1, 572), (R1, 570), (jl[0] + 6, 570)]
a, k = west, .3
while a > west - 540:               # once round the round house and half of it again
    t = (west - a) / 540
    way.append(ring(a, .55 - .19 * math.sin(math.pi * min(1, max(0, (t - .25) / .5))) if t < .8 else .37 + .1 * (t - .8) * 5))
    a -= 5
way += [(jr[1] + 22, 568), (jr[0] + 74, 548), (jr[0] + 106, 500), (L3 - 6, 92), (L3 + 40, 58), (L3 + 50, 120), (L3 + 52, 430), (L3 + 44, 560),
        (L3 + 42, 676), (L3 + 56, 724), (L3 + 78, 704), (L3 + 48, 664), (L3 + 58, 590), (R3 - 6, 570), (END - 26, 570)]
for _ in range(3):                  # round the corners
    p = [way[0]]
    for a, b in zip(way, way[1:]):
        p += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
    way = p + [way[-1]]
total, step = length(way), 17
way = [cut(way, 0, i * total / round(total / step))[-1] if i else way[0] for i in range(round(total / step) + 1)]
total = length(way)


def when(test):
    return next(length(way[:i + 1]) / total for i, q in enumerate(way) if test(*q))


t2 = when(lambda x, y: x > marks[1])
stops = [when(lambda x, y: y < 575), t2 + (when(lambda x, y: x > marks[2]) - t2) * .5, 1]

# ------------------------------------------------------------ the drawing

arc = lambda a, b: "".join(f"L{num(x)} {num(y)}" for x, y in (ring(t) for t in [a + (b - a) * i / 6 for i in range(7)]))
hole = lambda p: d(p[:3], True)
rooms = [
    d(one, False) + arc(180 - side(BAR2), 180 - side(BAR)) + "Z" + hole(yard1),
    d(turn[:-1], True) + d(core[:-1], True),
    d(three, False) + arc(side(BAR2), side(BAR)) + "Z" + hole(yard3),
]


def group(name, items, **kw):
    extra = "".join(f' {k}="{v}"' for k, v in kw.items())
    return f'<g class="{name}"{extra}>' + "".join(f'<path pathLength="1" style="--i:{i}" d="{p}"/>' for i, p in enumerate(items)) + "</g>"


svg = f'<svg viewBox="-22 -12 {num(END + 44)} {DIM + 34}" aria-hidden="true" focusable="false">'
svg += "".join(f'<path class="room" fill-rule="evenodd" d="{r}"/>' for r in rooms)
svg += group("green", green) + group("stuff", stuff)
svg += f'<path class="trail" d="{d(way)}"/>'
svg += group("thin", thin) + group("glass", glass) + group("glass faces", faces) + group("doors", doors) + group("walls", walls)
svg += f'<g class="dims"><path pathLength="1" d="{dims}"/>{says}</g>'
for i, ((x, y), (tx, ty)) in enumerate(tags):
    svg += (f'<g class="tag" style="--i:{i}"><path d="{d([(x, y), (tx, ty)])}"/><circle class="dot" cx="{num(tx)}" cy="{num(ty)}" r="4"/>'
            f'<circle class="disc" cx="{num(x)}" cy="{num(y)}" r="29"/><text x="{num(x)}" y="{num(y)}">{i + 1}</text></g>')
ex, ey = way[-1]
svg += (f'<g class="man" transform="translate({num(ex)} {num(ey)})" data-stops="{" ".join(f"{s:.4f}" for s in stops)}" data-doors="{num(marks[1])} {num(marks[2])}">'
        '<g><ellipse rx="8.5" ry="18"/><circle r="9"/></g></g></svg>')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    f.write(svg)
print(f"{OUT}: {len(svg) / 1000:.1f} KB, way {total:.0f}, stops {[round(s, 3) for s in stops]}, width {END:.0f}")
