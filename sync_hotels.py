#!/usr/bin/env python3
"""Sync the pages of the hotels Tornado and Wave from ~/projects/sagarejo-house.

Works like sync_aragveli.py: the site/ folders of tornado/ and wave/ are copied into
content/hotel-tornado-project/ and content/hotel-wave-project/. Both pages stand where
the projects' ordinary pages were until 28 December 2026, at the same addresses, so old
links and search results stay right. Their tiles are content/projects/<slug> (`own: yes`).
The sync adds the round back arrow and the analytics.

Run `python3 build.py` afterwards to publish the copies into docs/.
Usage: python3 sync_hotels.py [tornado] [wave]
"""
import os
import re
import shutil
import sys

from build import CF_BEACON_TOKEN, url_for
from outside import once, write_all

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECTS = os.path.expanduser("~/projects/sagarejo-house")
SLUGS = {"tornado": "hotel-tornado-project", "wave": "hotel-wave-project"}

BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

# The way back, as on the villa's page: a visitor who came from our pages returns
# to the very spot they left, anyone else gets the homepage in their language.
# On phones there is no room for the arrow, a link and the language: the link goes,
# the button in the opening leads to the same place.
BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{position:fixed;z-index:20;top:14px;left:var(--edge);display:grid;place-items:center;width:45px;height:45px;border-radius:99px;background:var(--pill);color:#f6f0ea;transition:translate .35s,background .2s}
#back svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6}
#back:focus-visible{outline-color:#f6f0ea;outline-offset:-3px}
html:has(.bar.off) #back:not(:focus-visible){translate:0 -80px}
@media(hover:hover){#back:hover{background:#6d1a2d}}
@media(max-width:480px){.bar .links{display:none}}
@media print{#back{display:none}}
</style>
"""
BACK = """<a id="back" href="/" title="Kurdiani Architects" aria-label="Kurdiani Architects"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>
<script>
(function () {
  var a = document.getElementById('back'), n = history.length, from = document.referrer;
  if (from.indexOf(location.origin + '/') !== 0 || from.indexOf('/SLUG/') > 0) {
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


def sync(name, slug):
    src, dst = os.path.join(PROJECTS, name), os.path.join(HERE, "content", slug)
    site, new = os.path.join(src, "site"), dst + ".new"      # swapped in at the end: a sync that stops half-way changes nothing

    def dress(text, lang):
        """the arrow back to the site, the counter, and links to our other projects in this language"""
        text = once(text, "</head>", BACK_CSS + "</head>")
        text = once(text, '<nav class="bar">', BACK.replace("SLUG", slug) + '<nav class="bar">')
        text = re.sub(r'data-go="([^"]+)" href="[^"]*"', lambda m: f'data-go="{m[1]}" href="{url_for(lang, m[1])}"', text)
        return once(text, "</body>", BEACON + "\n</body>")

    def skip(folder, names):
        """the page itself is written below; of the flight only what a visitor needs"""
        out = {".DS_Store", "start.py", "check", "__pycache__"}
        if os.path.samefile(folder, site):
            out.add("index.html")
        return out & set(names)

    if os.path.isdir(new):
        shutil.rmtree(new)
    shutil.copytree(site, new, ignore=skip)      # view/, the 3D flight, is a link in the project and a real folder here
    shutil.copy2(os.path.join(src, "og.jpg"), os.path.join(new, "og.jpg"))
    with open(os.path.join(site, "index.html"), encoding="utf-8") as f:
        write_all(f.read(), new, slug, dress)
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    os.rename(new, dst)
    size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(dst) for f in fs)
    print(f"copied {site} -> content/{slug}/ ({size / 1e6:.1f} MB)")


for name in sys.argv[1:] or SLUGS:
    sync(name, SLUGS[name])
