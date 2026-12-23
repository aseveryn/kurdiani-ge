#!/usr/bin/env python3
"""Sync the second Sagarejo house, "Two Planes", from ~/projects/sagarejo-house/two-planes.

Works like sync_sagarejo.py: the project's site/ folder is copied as it is into
content/sagarejo-villa2/ and served at kurdiani.ge/sagarejo-villa2/. The page is
UNLISTED on purpose: the owner only wants to send the link to people. So it has
no project tile, is not in the sitemap, asks search engines not to list it, and
has no arrow back to the main site.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import os
import shutil

from build import CF_BEACON_TOKEN, DOMAIN, ga_snippet

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/projects/sagarejo-house/two-planes")
DST = os.path.join(HERE, "content", "sagarejo-villa2")
URL = f"{DOMAIN}/sagarejo-villa2/"
TITLE = "Две плиты"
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

if os.path.isdir(DST):
    shutil.rmtree(DST)
shutil.copytree(os.path.join(ROOT, "site"), DST, ignore=shutil.ignore_patterns(".DS_Store"))
shutil.copy2(os.path.join(ROOT, "og.jpg"), os.path.join(DST, "og.jpg"))

page = os.path.join(DST, "index.html")
text = open(page, encoding="utf-8").read()
assert text.count("</head>") == 1 and text.count("</body>") == 1
text = "".join(l for l in text.splitlines(True) if 'name="claude:search"' not in l)
text = text.replace("</head>", HEAD + "</head>").replace("</body>", BEACON + "\n</body>")
open(page, "w", encoding="utf-8").write(text)

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {ROOT}/site -> content/sagarejo-villa2/ ({size / 1e6:.1f} MB)")
