#!/usr/bin/env python3
"""Sync the page of the first Sagarejo house from ~/projects/sagarejo-house.

Two parts: villa/site is the brochure page, served at kurdiani.ge/sagarejo-villa/;
site/ is the walk through the 3D model, served at /sagarejo-villa/walk/ behind a
button that only computers show. Both are plain static files with relative URLs.
On the way in they get page metadata, the same analytics as every other page and
a way back. The walk is kept out of search results: the page before it is the one
to find.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import hashlib
import os
import re
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, ga_snippet

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/projects/sagarejo-house")
DST = os.environ.get("VILLA_DST") or os.path.join(HERE, "content", "sagarejo-villa")
URL = f"{DOMAIN}/sagarejo-villa/"
TITLE = "Sagarejo House, a family home in Kakheti"
DESC = ("A two-storey, four-bedroom house of brick, concrete and glass on a hillside in "
        "Sagarejo, Kakheti. Film, pictures by day and in the evening, floor plans.")

BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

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

BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{position:fixed;z-index:20;top:14px;left:var(--edge);display:grid;place-items:center;width:45px;height:45px;border-radius:99px;background:var(--pill);color:#f6f0ea;transition:translate .35s,background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline-color:#f6f0ea;outline-offset:-3px}
html:has(.bar.off) #back:not(:focus-visible){translate:0 -80px}
@media(hover:hover){#back:hover{background:#6d1a2d}}
@media print{#back{display:none}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer;
  if (from.indexOf(location.origin + '/') !== 0 || from.indexOf(location.origin + '/sagarejo-villa/') === 0) {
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


# The walk: its arrow leads to the brochure page
WALK_CSS = """<style>
#back{position:fixed;z-index:4;left:clamp(12px,2.4vw,32px);top:calc(clamp(12px,2vw,24px) + clamp(34px,4.6vw,58px)/2 - 20px);display:grid;place-items:center;width:44px;height:44px;border-radius:22px;background:var(--pill);color:#f4eeea;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);-webkit-tap-highlight-color:transparent;transition:background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline:2px solid #e8b7a8;outline-offset:-2px}
@media(hover:hover){#back:hover{background:#6d1a2d}}
header{left:calc(clamp(12px,2.4vw,32px) + 56px)}
@media(max-width:400px){h1{font-size:30px;line-height:34px}}
@media(max-width:374px){h1{font-size:25px}}
</style>
"""
WALK_BACK = """<a id="back" href="../" title="Back to the house" aria-label="Back to the house"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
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
    bar = '<nav class="bar">'
    assert text.count("</head>") == 1 and text.count("</body>") == 1 and text.count(bar) == 1
    return (text.replace("</head>", HEAD + BACK_CSS + "</head>").replace(bar, BACK + bar)
            .replace("</body>", BEACON + "\n</body>"))


def dress_walk(text):
    assert text.count("</head>") == 1 and text.count("</body>") == 1 and text.count("<header>") == 1
    text = "".join(l for l in text.splitlines(True) if 'name="claude:search"' not in l)
    head = f'<meta name="robots" content="noindex">\n<link rel="canonical" href="{URL}">\n{ga_snippet()}\n'
    return (text.replace("</head>", head + WALK_CSS + "</head>").replace("<header>", WALK_BACK + "<header>")
            .replace("</body>", BEACON + "\n</body>"))


if os.path.isdir(DST):
    shutil.rmtree(DST)
# "walk" in villa/site is a link for looking at the page locally; the real copy follows
shutil.copytree(os.path.join(ROOT, "villa", "site"), DST, ignore=shutil.ignore_patterns(".DS_Store", "walk"))
shutil.copytree(os.path.join(ROOT, "site"), os.path.join(DST, "walk"),
                ignore=shutil.ignore_patterns(".DS_Store", "grass.webp"))
shutil.copy2(os.path.join(ROOT, "villa", "og.jpg"), os.path.join(DST, "og.jpg"))
write(os.path.join(DST, "index.html"), dress(read(os.path.join(DST, "index.html"))))
write(os.path.join(DST, "walk", "index.html"), dress_walk(read(os.path.join(DST, "walk", "index.html"))))

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied villa/site and site -> {DST} ({size / 1e6:.1f} MB)")
