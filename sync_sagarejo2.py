#!/usr/bin/env python3
"""Sync the second Sagarejo house, "Horizon", from ~/projects/sagarejo-house/two-planes.

Works like sync_sagarejo.py, and the page looks like that one. Two parts: web/ is the
brochure page, served at kurdiani.ge/sagarejo-villa2/; site/ is the walk through the 3D
model, served at /sagarejo-villa2/walk/ behind a button that only computers show.
Both are UNLISTED on purpose: the owner only wants to send the link to people. So there
is no project tile, nothing in the sitemap, search engines are asked not to list them,
and the brochure page has no arrow back to the main site.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import hashlib
import os
import re
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, ga_snippet

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/projects/sagarejo-house/two-planes")
DST = os.environ.get("VILLA2_DST") or os.path.join(HERE, "content", "sagarejo-villa2")
URL = f"{DOMAIN}/sagarejo-villa2/"
TITLE = "Горизонт"
DESC = ("Современный дом на склоне в Сагареджо: два этажа, четыре спальни, две большие террасы. "
        "Обойдите сад и комнаты утром и вечером.")

HEAD = f"""<meta name="robots" content="noindex">
<meta name="description" content="{DESC}">
<meta property="og:type" content="website">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}og.jpg">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

# The walk: its arrow leads to the brochure page
WALK_CSS = """<style>
#back{position:fixed;z-index:4;left:clamp(12px,2.4vw,32px);top:calc(clamp(12px,2vw,24px) + clamp(34px,4.6vw,58px)/2 - 20px);display:grid;place-items:center;width:44px;height:44px;border-radius:22px;background:var(--pill);color:#f4eeea;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);-webkit-tap-highlight-color:transparent;transition:background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline:2px solid #e8b7a8;outline-offset:-2px}
@media(hover:hover){#back:hover{background:#6d1a2d}}
header{left:calc(clamp(12px,2.4vw,32px) + 56px)}
</style>
"""
WALK_BACK = """<a id="back" href="../" title="Назад к дому" aria-label="Назад к дому"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
"""


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def dress(text):
    # a mark that changes with the file, so nobody gets a new page with an old script
    def marked(m):
        with open(os.path.join(DST, m[2]), "rb") as f:
            return f'{m[1]}{m[2]}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    text = re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))"', marked, text)
    assert text.count("</head>") == 1 and text.count("</body>") == 1
    return text.replace("</head>", HEAD + "</head>").replace("</body>", BEACON + "\n</body>")


def dress_walk(text):
    assert text.count("</head>") == 1 and text.count("</body>") == 1 and text.count("<header>") == 1
    text = "".join(l for l in text.splitlines(True) if 'name="claude:search"' not in l)
    head = f'<meta name="robots" content="noindex">\n{ga_snippet()}\n'
    return (text.replace("</head>", head + WALK_CSS + "</head>").replace("<header>", WALK_BACK + "<header>")
            .replace("</body>", BEACON + "\n</body>"))


if os.path.isdir(DST):
    shutil.rmtree(DST)
# "walk" in web/ is a link for looking at the page locally; the real copy follows
shutil.copytree(os.path.join(ROOT, "web"), DST, ignore=shutil.ignore_patterns(".DS_Store", "walk"))
shutil.copytree(os.path.join(ROOT, "site"), os.path.join(DST, "walk"), ignore=shutil.ignore_patterns(".DS_Store"))
shutil.copy2(os.path.join(ROOT, "og.jpg"), os.path.join(DST, "og.jpg"))
write(os.path.join(DST, "index.html"), dress(read(os.path.join(DST, "index.html"))))
write(os.path.join(DST, "walk", "index.html"), dress_walk(read(os.path.join(DST, "walk", "index.html"))))

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied two-planes/web and site -> {DST} ({size / 1e6:.1f} MB)")
