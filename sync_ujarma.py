#!/usr/bin/env python3
"""Sync the Ujarma resort brochure from ~/projects/sagarejo-house/ujarma.

Works like sync_sagarejo2.py: the project's site/ folder is copied into
content/ujarma/ and served at kurdiani.ge/ujarma/. The page is UNLISTED on
purpose: the owner only wants to send the link to people. So it has no project
tile, is not in the sitemap, asks search engines not to list it, and has no
arrow back to the main site.

The project keeps two versions. The owner chose the one that opens with a film
(site/v2.html, 2026-12-24), so that is what is served here as index.html. The
one that opens by scrolling (site/index.html) stays in the project only.
/ujarma/v2.html was sent around before the choice and now leads to /ujarma/.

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


def dress(text):
    """what every page of the site carries, plus the request not to list it"""
    head = f"""<meta name="robots" content="noindex">
<meta name="description" content="{DESC}">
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
    assert text.count("</head>") == 1 and text.count("</body>") == 1
    return text.replace("</head>", head + "</head>").replace("</body>", BEACON + "\n</body>")


if os.path.isdir(DST):
    shutil.rmtree(DST)
site = os.path.join(ROOT, "site")
shutil.copytree(site, DST, ignore=shutil.ignore_patterns(
    ".DS_Store", "index.html", "v2.html", "open-scroll.js", "order.png"))
shutil.copy2(os.path.join(ROOT, "og.jpg"), os.path.join(DST, "og.jpg"))

with open(os.path.join(site, "v2.html"), encoding="utf-8") as f:
    text = dress(f.read())
for name, content in (("index.html", text), ("v2.html", MOVED)):
    with open(os.path.join(DST, name), "w", encoding="utf-8") as f:
        f.write(content)

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {site} -> content/ujarma/ ({size / 1e6:.1f} MB)")
