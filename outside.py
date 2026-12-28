"""A page made in another project, brought to three addresses, one per language.

Used by sync_ujarma.py and sync_sagarejo.py. In the project such a page is one
file in English, and its script puts in the other languages. Search engines need
more: the words of each language in the HTML of its own address. So the sync writes
index.<lang>.html for every language, and build.py puts them in place, as with the
cathedral and the Kutaisi resort (`own: yes` in the project's tile). The files
behind the pages are shared, hence the full paths; data-root tells the page's
script that the address decides the language."""
import hashlib
import html
import json
import os
import re

from build import DOMAIN, GA_MEASUREMENT_ID, LANGS, ga_snippet, url_for

UNIT = {"en": "m²", "ru": "м²", "ka": "მ²"}


def texts(site):
    with open(os.path.join(site, "texts.js"), encoding="utf-8") as f:
        return json.loads(re.fullmatch(r"const T=(.*);\n", f.read(), re.S)[1])


def addresses(slug):
    return {l["code"]: url_for(l["code"], slug + "/") for l in LANGS}


def once(text, old, new):
    assert text.count(old) == 1, (old, text.count(old))
    return text.replace(old, new)


def words(text, T, lang, slug):
    """the page in one language: every marked place gets its words, as page.js does it"""
    def fill(pattern, marks, text):
        text, n = re.subn(pattern, lambda m: m[1] + html.escape(T[m[2]][lang]) + (m[3] if m.re.groups > 2 else ""), text)
        assert n == len(re.findall(marks, text)), f"{slug}: {marks} {n}"
        return text
    text = fill(r'(<[^<>]*\bdata-k="([^"]+)"[^<>]*>)[^<]*', r"\bdata-k=", text)
    text = fill(r'(\bdata-l="([^"]+)" aria-label=")[^"]*', r"\bdata-l=", text)
    text, n = re.subn(r'\balt="[^"]*" data-alt="?(\w+)"?', lambda m: f'alt="{html.escape(T[m[1]][lang])}" data-alt="{m[1]}"', text)
    assert n == len(re.findall(r"\bdata-alt=", text)), f"{slug}: data-alt {n}"
    def number(m):
        v = m[1] if lang == "en" else m[1].replace(",", "\u00a0").replace(".", ",")
        return f'<span data-n="{m[1]}">{v}\u00a0{UNIT[lang]}</span>'
    text = re.sub(r'<span data-n="([\d.,]+)">[^<]*</span>', number, text)
    text = re.sub(r"<title>[^<]*", lambda m: "<title>" + html.escape(T["title"][lang]), text, count=1)
    return once(text, '<html lang="en">', f'<html lang="{lang}" data-root="/{slug}/">')


def rooted(text, dst, slug):
    """full paths, and a mark that changes with the file, so nobody gets a new page with an old script"""
    def marked(m):
        with open(os.path.join(dst, m[2]), "rb") as f:
            return f'{m[1]}{m[2]}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    text = re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))"', marked, text)
    # one file in an attribute, or several in a srcset
    text = re.sub(r'(\b(?:href|src|poster)=")(?![/#]|[a-z]+:)', rf"\1/{slug}/", text)
    text = re.sub(r'(\bsrcset=")([^"]*)', lambda m: m[1] + ", ".join(f"/{slug}/{x.strip()}" for x in m[2].split(",")), text)
    for f in set(re.findall(rf'(?<=["\s])/{slug}/([\w/.-]+\.\w+)', text)):
        assert os.path.isfile(os.path.join(dst, f)), f"{slug}: {f} is missing"
    return text


def share(T, lang, slug, text):
    """what every page of the site carries in its head. The addresses with ?lang= that
    were sent around before each language had its own lead to the right one of them;
    analytics still learn where the visitor came from (language_entry in build.py)."""
    at = addresses(slug)
    url = DOMAIN + at[lang]
    title, desc = (html.escape(T[k][lang]) for k in ("title", "sub"))
    others = "".join(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}{p}">\n' for l, p in at.items())
    head = f"""<script>(()=>{{const u=new URL(location),A={json.dumps(at)},a=A[u.searchParams.get('lang')];if(!a)return;
u.searchParams.delete('lang');if(a===u.pathname)return history.replaceState(null,'',u);
u.pathname=a;document.documentElement.style.visibility='hidden';window['ga-disable-{GA_MEASUREMENT_ID}']=true;
try{{sessionStorage.setItem('came-from',document.referrer)}}catch{{}}location.replace(u)}})()</script>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
{others}<link rel="alternate" hreflang="x-default" href="{DOMAIN}{at['ka']}">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{DOMAIN}/{slug}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
    return once(text, "</head>", head + "</head>")


def write_all(page, dst, slug, dress):
    """index.<lang>.html for every language; dress adds what only this page has"""
    T = texts(dst)
    for lang in addresses(slug):
        text = share(T, lang, slug, dress(rooted(words(page, T, lang, slug), dst, slug), lang))
        with open(os.path.join(dst, f"index.{lang}.html"), "w", encoding="utf-8") as f:
            f.write(text)
