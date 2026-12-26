#!/usr/bin/env python3
"""The mark: a K that is half built and half drawn.

The wall and the leg are solid, the raised arm is still an outline: "from the
first sketch to the finished building". On the home page it follows the
opening (see .mark in main.css and `emblem` in site.js): all outline while the
scene is a drawing, built by day, and in the evening the arm lights up like a
window.

build.py takes the inline SVG from here. Run by hand after a change of shape:

    python3 logo.py        # writes the browser-tab and phone icons
"""
import os

from PIL import Image, ImageDraw

H = 48                                   # height; the arms run at 45 degrees
INK, BONE, NIGHT, LAMP = "#24272c", "#eee4dc", "#1c0d13", "#f0c674"


def shapes(stem=7, arm=10.5, line=1.7):
    """Polygons as (wall, leg, arm), each as (outside, inside of its outline)."""
    h, r = H / 2, line * 2 ** .5
    wall = ([(0, 0), (stem, 0), (stem, H), (0, H)],
            [(line, line), (stem - line, line), (stem - line, H - line), (line, H - line)])

    def slope(up):
        # a 45 degree band between the middle and the top or the bottom
        y0, y1, s = (h, 0, -1) if up else (h, H, 1)
        return ([(stem, y0), (stem + arm, y0), (stem + arm + h, y1), (stem + h, y1)],
                [(stem + line + r, y0 + s * line), (stem + arm + line - r, y0 + s * line),
                 (stem + arm + h - line - r, y1 - s * line), (stem + h - line + r, y1 - s * line)])
    return wall, slope(False), slope(True)


def d(*polygons):
    return "".join("M" + "L".join(f"{x:.4g} {y:.4g}" for x, y in p) + "Z" for p in polygons)


def svg():
    wall, leg, arm = shapes()
    width = arm[0][2][0]
    return (f'<svg class="mark" viewBox="0 0 {width:g} {H}" aria-hidden="true">'
            f'<path class="mark-light" d="{d(arm[1])}"/>'
            f'<path fill-rule="evenodd" d="{d(*wall, *leg, *arm)}"/>'
            f'<path class="mark-built" d="{d(wall[0], leg[0])}"/></svg>')


def icon(size, corner, height, stem=8.5, arm=12.5):
    """The evening version on a dark tile: at 16 pixels an outline would be
    lost, a lit arm is not."""
    k = 16
    im = Image.new("RGBA", (size * k, size * k), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    draw.rounded_rectangle((0, 0, size * k - 1, size * k - 1), corner * size * k, fill=NIGHT)
    wall, leg, up = (s[0] for s in shapes(stem, arm))
    scale = height * size * k / H
    left, top = (size * k - (stem + arm + H / 2) * scale) / 2, (size * k - H * scale) / 2
    left, top = round(left / k) * k, round(top / k) * k          # the wall stands on whole pixels
    for shape, colour in ((wall, BONE), (leg, BONE), (up, LAMP)):
        draw.polygon([(left + x * scale, top + y * scale) for x, y in shape], fill=colour)
    return im.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "static")
    # 48 is the size Google shows beside a search result
    tabs = [icon(16, .2, .75, 9.6, 14), icon(32, .2, .69, 9, 13), icon(48, .2, .667)]
    tabs[2].save(os.path.join(out, "favicon.ico"), append_images=tabs[:2], sizes=[(16, 16), (32, 32), (48, 48)])
    tabs[1].save(os.path.join(out, "favicon-32.png"), optimize=True)
    # phones round the corners themselves
    icon(180, 0, .54).convert("RGB").save(os.path.join(out, "apple-touch-icon.png"), optimize=True)
