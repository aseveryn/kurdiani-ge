#!/usr/bin/env python3
"""Sync the Sagarejo villa page from ~/projects/sagarejo-house.

That project builds an interactive 3D presentation in its site/ folder: plain
static files with relative URLs, so they are copied as they are into
content/sagarejo-villa/ and served at kurdiani.ge/sagarejo-villa/. Only
index.html changes on the way in: page metadata, a noindex tag (the page is
linked from its project tile but kept out of search engines) and the same analytics as every
other page.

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
<meta name="robots" content="noindex">
<link rel="canonical" href="{URL}">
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
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns(".DS_Store", "grass.webp"))
shutil.copy2(OG, os.path.join(DST, "og.jpg"))

page = os.path.join(DST, "index.html")
text = open(page, encoding="utf-8").read()
assert text.count("</head>") == 1 and text.count("</body>") == 1
text = "".join(l for l in text.splitlines(True) if 'name="claude:search"' not in l)
text = text.replace("</head>", HEAD + "</head>").replace("</body>", BEACON + "\n</body>")
open(page, "w", encoding="utf-8").write(text)

size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
print(f"copied {SRC} -> content/sagarejo-villa/ ({size / 1e6:.1f} MB)")
