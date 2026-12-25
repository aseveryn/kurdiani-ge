#!/usr/bin/env python3
"""Sync the Ujarma resort brochure from ~/projects/sagarejo-house/ujarma.

Works like sync_sagarejo2.py: the project's site/ folder is copied into
content/ujarma/ and served at kurdiani.ge/ujarma/. Unlisted for its first day,
it became a project and the opening of the landing page at the owner's wish
(2026-12-24): its tile is content/projects/ujarma, the opening's pictures are in
content/home/scene/.

The project keeps two versions. The owner chose the one that opens with a film
(site/v2.html, 2026-12-24), so that is what is served here as index.html. The
one that opens by scrolling (site/index.html) stays in the project only.
/ujarma/v2.html was sent around before the choice and now leads to /ujarma/.

The 3D view of the resort (/ujarma/walk/, linked in the project's site/ folder)
comes along with its own index.html. The page leads to it.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import hashlib
import os
import re
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, ga_snippet

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/projects/sagarejo-house/ujarma")
DST = os.path.join(HERE, "content", "ujarma")
URL = f"{DOMAIN}/ujarma/"
TITLE = "Ujarma, a resort in Kakheti"
DESC = ("Three hotels, 31 villas, a water park and a concert hall on a hillside "
        "in Kakheti, 36 km from Tbilisi. A preliminary design.")

BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")


MOVED = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Ujarma, a resort in Kakheti</title><meta name="robots" content="noindex">
<script>location.replace('./'+location.search+location.hash)</script><meta http-equiv="refresh" content="0;url=./"></head>
<body><a href="./">Ujarma, a resort in Kakheti</a></body></html>
"""


# The way back, as on the villa's page: a visitor who came from our pages returns
# to the very spot they left, anyone else gets the homepage in their language.
# On phones there is no room for the arrow, a link and the language: the link goes,
# the button in the opening leads to the same place.
BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{position:fixed;z-index:20;top:14px;left:var(--edge);display:grid;place-items:center;width:45px;height:45px;border-radius:99px;background:var(--pill);color:#f6f0ea;transition:translate .35s,background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline-color:#f6f0ea;outline-offset:-3px}
html:has(.bar.off) #back:not(:focus-visible){translate:0 -80px}
@media(hover:hover){#back:hover{background:#6d1a2d}}
@media(max-width:480px){.bar .links{display:none}}
@media print{#back{display:none}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer;
  if (from.indexOf(location.origin + '/') !== 0 || from.indexOf(location.origin + '/ujarma') === 0) {
    a.addEventListener('click', function () { var l = document.documentElement.lang; a.href = l === 'ka' ? '/' : '/' + l + '/'; });
    return;
  }
  a.href = from;
  a.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || n < 2 || history.length !== n) return;
    e.preventDefault(); history.back();
  });
})();
</script>
"""


def dress(text):
    """what every page of the site carries, and the arrow back to it"""
    head = f"""<meta name="description" content="{DESC}">
<link rel="canonical" href="{URL}">
<meta property="og:type" content="website">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}og.jpg">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
    # a mark that changes with the file, so nobody gets a new page with an old script
    def marked(m):
        with open(os.path.join(DST, m[2]), "rb") as f:
            return f'{m[1]}{m[2]}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    text = re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))"', marked, text)
    bar = '<nav class="bar">'
    assert text.count("</head>") == 1 and text.count("</body>") == 1 and text.count(bar) == 1
    return (text.replace("</head>", head + BACK_CSS + "</head>").replace(bar, BACK + bar)
            .replace("</body>", BEACON + "\n</body>"))


if os.path.isdir(DST):
    shutil.rmtree(DST)
site = os.path.join(ROOT, "site")



def skip(folder, names):
    """v1 of the page stays in the project; the 3D view's own index.html comes along"""
    out = {"index.html", "v2.html", "open-scroll.js", "order.png"} if folder == site else set()
    return {n for n in names if n in out or n in (".DS_Store", "sheet.js")}  # sheet.js: only for checking


shutil.copytree(site, DST, ignore=skip)
shutil.copy2(os.path.join(ROOT, "og.jpg"), os.path.join(DST, "og.jpg"))

with open(os.path.join(site, "v2.html"), encoding="utf-8") as f:
    text = dress(f.read())
for name, content in (("index.html", text), ("v2.html", MOVED)):
    with open(os.path.join(DST, name), "w", encoding="utf-8") as f:
        f.write(content)

walk = os.path.join(DST, "walk", "index.html")
with open(walk, encoding="utf-8") as f:
    text = f.read()
assert text.count("</head>") == 1 and text.count("</body>") == 1
share = f"""<link rel="canonical" href="{URL}walk/">
<meta property="og:type" content="website">
<meta property="og:title" content="Ujarma: the resort in 3D">
<meta property="og:description" content="Fly round every building of the resort, by day and in the evening.">
<meta property="og:url" content="{URL}walk/">
<meta property="og:image" content="{URL}walk/og.jpg">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
with open(walk, "w", encoding="utf-8") as f:
    f.write(text.replace("</head>", share + "</head>").replace("</body>", BEACON + "\n</body>"))

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {site} -> content/ujarma/ ({size / 1e6:.1f} MB)")
