#!/usr/bin/env python3
"""Sync the page of the cathedral "Spiral" from ~/projects/sagarejo-house/church.

Works like sync_kutaisi.py: the project's site/ folder (with the 3D flight, view/)
is copied into content/orthodox-church-project/. Since 2026-12-26 this page stands
where the project's ordinary page was (one photo of the paper model), at the same
three addresses, so old links and search results stay right:
/orthodox-church-project/, /ru/orthodox-church-project/, /en/orthodox-church-project/.
Its tile is content/projects/orthodox-church-project (`own: yes`).

The project has one page that changes its language in place. Here every language
has its words already in the HTML (index.<lang>.html, put in place by build.py).
The files behind them are shared, hence the full paths; data-root tells the page's
script that the address decides the language.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import html
import json
import os
import re
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, LANGS, ga_snippet, url_for

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser("~/projects/sagarejo-house/church")
SITE = os.path.join(SRC, "site")
SLUG = "orthodox-church-project"
DST = os.path.join(HERE, "content", SLUG)
NEW = DST + ".new"               # swapped in at the end: a sync that stops half-way changes nothing
ROOT = f"/{SLUG}/"
URLS = {l["code"]: url_for(l["code"], SLUG + "/") for l in LANGS}

BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

# The way back, as on Ujarma's page: a visitor who came from our pages returns to
# the very spot they left, anyone else gets the homepage in their language. This
# page has no bar of its own, so the arrow itself steps aside while one scrolls down.
BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{position:fixed;z-index:20;top:max(18px,env(safe-area-inset-top));left:var(--pad);display:grid;place-items:center;width:45px;height:45px;border-radius:99px;background:#14171ff2;color:#efe7d8;transition:translate .35s,background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back.off:not(:focus-visible){translate:0 -90px}
@media(hover:hover){#back:hover{background:#2b303b}}
@media print{#back{display:none}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer, y = 0;
  addEventListener('scroll', function () {
    var now = Math.max(0, scrollY);
    if (Math.abs(now - y) < 6) return;
    a.classList.toggle('off', now > y && now > 80); y = now;
  }, { passive: true });
  if (from.indexOf(location.origin + '/') !== 0 || from.indexOf('/orthodox-church-project') > 0) {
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
    text = once(text, ' selected>', '>')
    text = once(text, f'<option value="{lang}">', f'<option value="{lang}" selected>')
    order = {"ka": ("ka", "en", "ru"), "en": ("en", "ka", "ru"), "ru": ("ru", "en", "ka")}[lang]
    def reorder_films(m):
        links = dict(re.findall(r'(<a [^>]*data-film="(ru|en|ka)"[^>]*>.*?</a>)', m[2]))
        if len(links) == 3:
            by_code = {code: tag for tag, code in links.items()}
            return m[1] + "".join(by_code[c] for c in order) + m[3]
        return m[0]
    text = re.sub(r'(<div class="row">)((?:<a [^>]*data-film="(?:ru|en|ka)"[^>]*>.*?</a>){3})(</div>)', reorder_films, text)
    return once(text, '<html lang="ru">', f'<html lang="{lang}" data-root="{ROOT}">')


def rooted(text):
    """full paths; the marks that change with a file are in the source page already"""
    text = re.sub(r'(?<=[" ])((?:pics|film|fonts|view)/[\w.-]+)', ROOT + r"\1", text)
    return re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js)\?\w+")', rf"\g<1>{ROOT}\2", text)


def dress(text, lang):
    """what every page of the site carries, and the arrow back to it"""
    url = DOMAIN + URLS[lang]
    title, desc = (html.escape(T[k][lang]) for k in ("title", "sub"))
    others = "".join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{p}">\n' for l, p in URLS.items())
    head = f"""<meta name="description" content="{desc}">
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
    text = once(text, '<meta name="robots" content="noindex">', "")
    text = once(text, "</head>", head + BACK_CSS + "</head>")
    text = once(text, '<select id="lang"', BACK + '<select id="lang"')
    return once(text, "</body>", BEACON + "\n</body>")


# only what the page shows: the project also keeps views it no longer uses
SHOWN = set(re.findall(r"pics/([\w.-]+)", PAGE))


def skip(folder, names):
    out = {".DS_Store"}
    if os.path.samefile(folder, SITE):
        out.add("index.html")
    if os.path.basename(folder) == "pics":
        out |= set(names) - SHOWN
    return out & set(names)


if os.path.isdir(NEW):
    shutil.rmtree(NEW)
shutil.copytree(SITE, NEW, ignore=skip)      # view/ is a link in the project and a real folder here
shutil.copy2(os.path.join(SRC, "og.jpg"), os.path.join(NEW, "og.jpg"))
assert len(SHOWN - set(os.listdir(os.path.join(NEW, "pics")))) == 0
for lang in URLS:
    text = dress(rooted(words(PAGE, lang)), lang)
    for f in set(re.findall(rf'(?<=[" ]){ROOT}([\w/.-]+\.\w+)', text)):
        assert os.path.isfile(os.path.join(NEW, f)), f"{lang}: {f} is missing"
    with open(os.path.join(NEW, f"index.{lang}.html"), "w", encoding="utf-8") as f:
        f.write(text)
if os.path.isdir(DST):
    shutil.rmtree(DST)
os.rename(NEW, DST)

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {SITE} -> content/{SLUG}/ ({size / 1e6:.1f} MB)")
