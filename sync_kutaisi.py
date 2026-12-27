#!/usr/bin/env python3
"""Sync the Kutaisi land page from ~/projects/sagarejo-house/kutaisi-land.

Works like sync_ujarma.py: the project's site/ folder is copied into
content/kutaisi-project/. Since 2026-12-26 this is the page with the film, the map
and the countdown; the first one (from the separate ~/projects/kutaisi-land repo,
unpacked by flatten_kutaisi.py) is in git before that commit.

The project has one page that changes its language in place. Here every language
keeps the address it always had (/, ge/, ru/: KUTAISI_PATHS in build.py), with its
own words already in the HTML, so that search engines and shared links get the
right one. The files behind them are shared, hence the full paths; data-root tells
the page's scripts that the address decides the language.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import hashlib
import html
import json
import os
import re
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, KUTAISI_PATHS, ga_snippet

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser("~/projects/sagarejo-house/kutaisi-land")
SITE = os.path.join(SRC, "site")
DST = os.path.join(HERE, "content", "kutaisi-project")
NEW = DST + ".new"               # swapped in at the end: a sync that stops half-way changes nothing
ROOT = KUTAISI_PATHS["en"]       # /kutaisi-project/

BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

# The way back, as on Ujarma's page: a visitor who came from our pages returns to
# the very spot they left, anyone else gets the homepage in their language.
BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{position:fixed;z-index:20;top:14px;left:var(--edge);display:grid;place-items:center;width:calc(1rem + 30px);height:calc(1rem + 30px);background:rgb(27 17 22/.94);color:var(--ivory);transition:translate .35s var(--out),background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline-color:var(--ivory);outline-offset:-4px}
html:has(.bar.off:not(:focus-within)) #back:not(:focus-visible){translate:0 -80px}
@media(hover:hover){#back:hover{background:#46343b}}
@media(max-width:345px){#back{width:40px}:lang(ka) .bar{font-size:.86rem}.bar select{padding-left:11px!important;padding-right:30px!important}.bar .to{padding-left:13px!important;padding-right:13px!important}}
@media print{#back{display:none}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer;
  if (from.indexOf(location.origin + '/') !== 0 || from.indexOf(location.origin + '/kutaisi-project') === 0) {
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

with open(os.path.join(SITE, "texts.js"), encoding="utf-8") as f:
    T = json.loads(re.fullmatch(r"const T=(.*);\n", f.read(), re.S)[1])
with open(os.path.join(SITE, "index.html"), encoding="utf-8") as f:
    PAGE = f.read()


def words(text, lang):
    """the page in one language: every marked place gets its words, as page.js does it"""
    say = lambda k: html.escape(T[k][lang])
    text = re.sub(r'(data-k="([^"]+)"[^>]*>)[^<]*', lambda m: m[1] + say(m[2]), text)
    text = re.sub(r'(data-l="([^"]+)" aria-label=")[^"]*', lambda m: m[1] + say(m[2]), text)
    text = re.sub(r'alt="[^"]*" data-alt="([^"]+)"', lambda m: f'alt="{say(m[1])}" data-alt="{m[1]}"', text)
    # the brochure is one file for each language (data-h: its name)
    text = re.sub(r'(data-h="([^"]+)" href=")[^"]*', lambda m: f"{m[1]}briefs/kutaisi-airport-{m[2]}-{lang}.pdf", text)
    text = re.sub(r"<title>[^<]*", lambda m: "<title>" + say("title"), text)
    text = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + say("sub"), text)
    return text.replace('<html lang="en">', f'<html lang="{lang}" data-root="{ROOT}">')


def rooted(text):
    """full paths, and a mark that changes with the file, so nobody gets a new page with an old script"""
    text = re.sub(r'(?<=[" ])((?:pics|film|clips|fonts|briefs)/[\w.-]+)', ROOT + r"\1", text)

    def marked(m):
        with open(os.path.join(SITE, m[2]), "rb") as f:
            return f'{m[1]}{ROOT}{m[2]}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    return re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))"', marked, text)


def dress(text, lang):
    """what every page of the site carries, and the arrow back to it"""
    url = DOMAIN + KUTAISI_PATHS[lang]
    title, desc = (html.escape(T[k][lang]) for k in ("title", "sub"))
    others = "".join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{p}">\n' for l, p in KUTAISI_PATHS.items())
    head = f"""<link rel="canonical" href="{url}">
{others}<link rel="alternate" hreflang="x-default" href="{DOMAIN}{KUTAISI_PATHS['ka']}">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{DOMAIN}{ROOT}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
    bar = '<nav class="bar">'
    assert text.count("</head>") == 1 and text.count("</body>") == 1 and text.count(bar) == 1
    return (text.replace("</head>", head + BACK_CSS + "</head>").replace(bar, BACK + bar)
            .replace("</body>", BEACON + "\n</body>"))


# only what the page shows: the project also keeps views and a font it no longer uses
SHOWN = set(re.findall(r'data-n="([a-z]+)"', PAGE)) | {"top"}


def skip(folder, names):
    out = {".DS_Store"}
    if folder == SITE:
        out.add("index.html")
    if os.path.basename(folder) == "pics":
        out |= {n for n in names if n.split("-")[0] not in SHOWN or n.startswith("top-eve")}
    if os.path.basename(folder) == "fonts":
        out |= {n for n in names if n.startswith("Jost")}
    return out & set(names)


if os.path.isdir(NEW):
    shutil.rmtree(NEW)
shutil.copytree(SITE, NEW, ignore=skip)
shutil.copy2(os.path.join(SRC, "og.jpg"), os.path.join(NEW, "og.jpg"))
for lang, path in KUTAISI_PATHS.items():
    text = dress(rooted(words(PAGE, lang)), lang)
    for f in set(re.findall(rf'{ROOT}([\w/.-]+\.\w+)', text)):
        assert os.path.isfile(os.path.join(NEW, f)), f"{lang}: {f} is missing"
    out = os.path.join(NEW, path[len(ROOT):], "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
if os.path.isdir(DST):
    shutil.rmtree(DST)
os.rename(NEW, DST)

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {SITE} -> content/kutaisi-project/ ({size / 1e6:.1f} MB)")
