#!/usr/bin/env python3
"""Sync the Ujarma resort brochure from ~/projects/sagarejo-house/ujarma.

Works like sync_sagarejo2.py: the project's site/ folder is copied into
content/ujarma/ and served at kurdiani.ge/ujarma/. The page is UNLISTED on
purpose: the owner only wants to send the link to people. So it has no project
tile, is not in the sitemap, asks search engines not to list it, and has no
arrow back to the main site.

index.html is the version one scrolls through. The version that opens with a
film goes along only once its film exists, as kurdiani.ge/ujarma/v2.html; it
shares pictures, texts and styles with the first. The owner will choose one.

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


def dress(text, url):
    """what every page of the site carries, plus the request not to list it"""
    head = f"""<meta name="robots" content="noindex">
<meta name="description" content="{DESC}">
<meta property="og:type" content="website">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{URL}og.jpg">
<meta name="twitter:card" content="summary_large_image">
{ga_snippet()}
"""
    # a mark that changes with the file, so nobody gets a new page with an old script
    def marked(m):
        with open(os.path.join(DST, m[2]), "rb") as f:
            return f'{m[1]}{m[2]}?v={hashlib.md5(f.read()).hexdigest()[:8]}"'
    text = re.sub(r'((?:href|src)=")([\w-]+\.(?:css|js))"', marked, text)
    assert text.count("</head>") == 1 and text.count("</body>") == 1
    return text.replace("</head>", head + "</head>").replace("</body>", BEACON + "\n</body>")


if os.path.isdir(DST):
    shutil.rmtree(DST)
site = os.path.join(ROOT, "site")
film = os.path.isdir(os.path.join(site, "film"))
skip = [".DS_Store"] + ([] if film else ["v2.html", "film.css", "open-film.js"])
shutil.copytree(site, DST, ignore=shutil.ignore_patterns(*skip))
shutil.copy2(os.path.join(ROOT, "og.jpg"), os.path.join(DST, "og.jpg"))

for name, url in (("index.html", URL), ("v2.html", URL + "v2.html"))[:2 if film else 1]:
    page = os.path.join(DST, name)
    text = open(page, encoding="utf-8").read()
    open(page, "w", encoding="utf-8").write(dress(text, url))

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {site} -> content/ujarma/ ({size / 1e6:.1f} MB{', with the film version' if film else ''})")
