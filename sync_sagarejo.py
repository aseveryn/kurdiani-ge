#!/usr/bin/env python3
"""Sync the Sagarejo villa page from ~/projects/sagarejo-house.

That project builds an interactive 3D presentation in its site/ folder: plain
static files with relative URLs, so they are copied as they are into
content/sagarejo-villa/ and served at kurdiani.ge/sagarejo-villa/. Only
index.html changes on the way in: page metadata, the same analytics as every
other page, and a button back to the main site, which the standalone page has
no use for.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import os
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, ga_snippet

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser("~/projects/sagarejo-house/site")
OG = os.path.expanduser("~/projects/sagarejo-house/og.jpg")
DST = os.path.join(HERE, "content", "sagarejo-villa")
URL = f"{DOMAIN}/sagarejo-villa/"
TITLE = "Sagarejo House"
DESC = ("A two-storey, four-bedroom house on a hillside in Sagarejo, Kakheti. "
        "Look around the garden and every room, in the morning and at dusk.")

HEAD = f"""<meta name="description" content="{DESC}">
<link rel="canonical" href="{URL}">
<meta property="og:type" content="website">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}og.jpg">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
# The way back. A visitor who came from our pages returns to the very spot they
# left (language, scroll and all); anyone else gets the homepage. The arrow
# sits on the title's own line: below it start the plan's dimensions.
BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{position:fixed;z-index:4;left:clamp(12px,2.4vw,32px);top:calc(clamp(12px,2vw,24px) + clamp(34px,4.6vw,58px)/2 - 20px);display:grid;place-items:center;width:44px;height:44px;border-radius:22px;background:var(--pill);color:#f4eeea;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);-webkit-tap-highlight-color:transparent;transition:background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline:2px solid #e8b7a8;outline-offset:-2px}
@media(hover:hover){#back:hover{background:#6d1a2d}}
header{left:calc(clamp(12px,2.4vw,32px) + 56px)}
@media(max-width:400px){h1{font-size:30px;line-height:34px}}
@media(max-width:374px){h1{font-size:25px}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Back to Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer;
  if (from.indexOf(location.origin + '/') !== 0 || from.split('#')[0] === location.href.split('#')[0]) return;
  a.href = from;
  a.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || n < 2 || history.length !== n) return;
    e.preventDefault(); history.back();
  });
})();
</script>
"""
BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

if os.path.isdir(DST):
    shutil.rmtree(DST)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns(".DS_Store", "grass.webp"))
shutil.copy2(OG, os.path.join(DST, "og.jpg"))

page = os.path.join(DST, "index.html")
text = open(page, encoding="utf-8").read()
assert text.count("</head>") == 1 and text.count("</body>") == 1 and text.count("<header>") == 1
text = "".join(l for l in text.splitlines(True) if 'name="claude:search"' not in l)
text = (text.replace("</head>", HEAD + BACK_CSS + "</head>").replace("<header>", BACK + "<header>")
        .replace("</body>", BEACON + "\n</body>"))
open(page, "w", encoding="utf-8").write(text)

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {SRC} -> content/sagarejo-villa/ ({size / 1e6:.1f} MB)")
