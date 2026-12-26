#!/usr/bin/env python3
"""Sync the architecture page of the Kutaisi resort from ~/projects/sagarejo-house/kutaisi-land/project.

Works like sync_church.py: the page stands where the project's ordinary page was
(ten aerial pictures of the 2022 design), at the same three addresses, so old links
and search results stay right: /resort-complex-at-kutaisi-airport/, /ru/..., /en/...
Its tile is content/projects/resort-complex-at-kutaisi-airport (`own: yes`).

This page shows the buildings. The land as an investment (price, title, airport,
film) is /kutaisi-project/, made by sync_kutaisi.py; the end of this page leads
there in the reader's language, which matters for search too.

Every language has its words already in the HTML (index.<lang>.html, put in place by
build.py). The files behind them are shared, hence the full paths; data-root tells
the page's scripts that the address decides the language.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import hashlib
import html
import json
import os
import re
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, KUTAISI_PATHS, LANGS, ga_snippet, url_for

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser("~/projects/sagarejo-house/kutaisi-land/project")
SITE = os.path.join(SRC, "site")
SLUG = "resort-complex-at-kutaisi-airport"
DST = os.path.join(HERE, "content", SLUG)
TILE = os.path.join(HERE, "content", "projects", SLUG)
NEW = DST + ".new"               # swapped in at the end: a sync that stops half-way changes nothing
ROOT = f"/{SLUG}/"
URLS = {l["code"]: url_for(l["code"], SLUG + "/") for l in LANGS}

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
#back{position:fixed;z-index:20;top:14px;left:var(--edge);display:grid;place-items:center;width:calc(1rem + 30px);height:calc(1rem + 30px);border-radius:99px;background:var(--pill);color:#f6f0ea;transition:translate .35s,background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline-color:#f6f0ea;outline-offset:-4px;border-radius:99px}
html:has(.bar.off:not(:focus-within)) #back:not(:focus-visible){translate:0 -80px}
@media(hover:hover){#back:hover{background:#46343b}}
@media print{#back{display:none}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer;
  if (from.indexOf(location.origin + '/') !== 0 || from.indexOf('/resort-complex-at-kutaisi-airport') > 0) {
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


def once(text, old, new):
    assert text.count(old) == 1, (old, text.count(old))
    return text.replace(old, new)


def words(text, lang):
    """the page in one language: every marked place gets its words, as page.js does it"""
    say = lambda k: html.escape(T[k][lang])
    text = re.sub(r'(data-k="([^"]+)"[^>]*>)[^<]*', lambda m: m[1] + say(m[2]), text)
    text = re.sub(r'(data-l="([^"]+)" aria-label=")[^"]*', lambda m: m[1] + say(m[2]), text)
    text = re.sub(r'alt="[^"]*" data-alt="([^"]+)"', lambda m: f'alt="{say(m[1])}" data-alt="{m[1]}"', text)
    text = re.sub(r"<title>[^<]*", lambda m: "<title>" + say("title"), text)
    text = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + say("sub"), text)
    text = once(text, f'<option value="{lang}">', f'<option value="{lang}" selected>')
    text = once(text, 'href="https://kurdiani.ge/kutaisi-project/"', f'href="{KUTAISI_PATHS[lang]}"')
    text = once(text, 'href="https://kurdiani.ge/en/projects/"', f'href="{url_for(lang, "projects/")}"')
    return once(text, '<html lang="en">', f'<html lang="{lang}" data-root="{ROOT}">')


def rooted(text):
    """full paths, and a mark that changes with the file, so nobody gets a new page with an old script"""
    text = re.sub(r'(?<=[" ])((?:pics|film|clips|fonts)/[\w.-]+)', ROOT + r"\1", text)

    def marked(m):
        with open(os.path.join(SITE, m[2]), "rb") as f:
            return f'{m[1]}{ROOT}{m[2]}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    return re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))"', marked, text)


def dress(text, lang):
    """what every page of the site carries, and the arrow back to it"""
    url = DOMAIN + URLS[lang]
    title, desc = (html.escape(T[k][lang]) for k in ("title", "sub"))
    others = "".join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{p}">\n' for l, p in URLS.items())
    head = f"""<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="{url}">
{others}<link rel="alternate" hreflang="x-default" href="{DOMAIN}{URLS['ka']}">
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
    text = once(text, "</head>", head + BACK_CSS + "</head>")
    text = once(text, '<nav class="bar">', BACK + '<nav class="bar">')
    return once(text, "</body>", BEACON + "\n</body>")


# only what the page shows: the folders are shared with the investment page
PICS = set(re.findall(r'data-n="([a-z]+)" data-t', PAGE)) | {"top"}
CLIPS = set(re.findall(r'data-c="([a-z]+)"', PAGE))


def skip(folder, names):
    out = {".DS_Store"}
    here = os.path.basename(folder)
    if os.path.samefile(folder, SITE):
        out.add("index.html")
    if here == "pics":
        out |= {n for n in names if n.split("-")[0] not in PICS or n.startswith("top-eve")}
    if here == "clips":
        out |= {n for n in names if re.split(r"[-.]", n)[0] not in CLIPS}
    if here == "fonts":
        out |= {n for n in names if not n.startswith(("Jost", "NotoSansGeorgian"))}
    return out & set(names)


if os.path.isdir(NEW):
    shutil.rmtree(NEW)
shutil.copytree(SITE, NEW, ignore=skip)      # pics/, clips/, film/, fonts/ are links in the project and real folders here
shutil.copy2(os.path.join(SRC, "og.jpg"), os.path.join(NEW, "og.jpg"))
for n in PICS:
    for q in ("day",) if n == "top" else ("day", "eve"):
        for end in ("960.avif", "1600.avif", "2720.avif", "1600.jpg"):
            assert os.path.isfile(os.path.join(NEW, "pics", f"{n}-{q}-{end}")), (n, q, end)
for n in CLIPS:
    for end in ("-960.mp4", "-1600.mp4", ".jpg", "-end.jpg"):
        assert os.path.isfile(os.path.join(NEW, "clips", n + end)), (n, end)
for lang in URLS:
    text = dress(rooted(words(PAGE, lang)), lang)
    for f in set(re.findall(rf'(?<=[" ]){ROOT}([\w/.-]+\.\w+)', text)):
        assert os.path.isfile(os.path.join(NEW, f)), f"{lang}: {f} is missing"
    with open(os.path.join(NEW, f"index.{lang}.html"), "w", encoding="utf-8") as f:
        f.write(text)
if os.path.isdir(DST):
    shutil.rmtree(DST)
os.rename(NEW, DST)
for name in ("cover.jpg", os.path.join("images", "01.jpg")):       # the card: afterwards python3 drawings.py SLUG
    shutil.copy2(os.path.join(SRC, "card.jpg"), os.path.join(TILE, name))

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {SITE} -> content/{SLUG}/ ({size / 1e6:.1f} MB)")
