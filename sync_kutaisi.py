#!/usr/bin/env python3
"""Sync the Kutaisi land page from ~/projects/kutaisi-land.

The source repo no longer serves anything itself (its GitHub Pages is
disabled); kurdiani.ge/kutaisi-project/ is the only live copy.

The source pages are self-extracting bundles: ~2.6 MB each, everything
base64-inlined, nothing rendered until a JS runtime unpacks it. That is the
right shape for a portable artifact and the wrong one for a hosted page, so
each HTML file is flattened here into plain HTML plus shared assets (see
flatten_kutaisi.py). The bundle stays the editable source; only the published
copy is flattened.

Also on the way in: aseveryn.github.io meta URLs are rewritten to kurdiani.ge,
the Cloudflare beacon is injected, an arrow back to the main site is put in
front of the top bar, and the layout is made to fit phones (PHONE_CSS): the
source was drawn for wide screens and ran to 580-700px on a 390px phone. Everything else (og.jpg, briefs/, …) is
copied verbatim.

Run `python3 build.py` afterwards to publish the copy into docs/.
"""
import os
import re
import shutil

from build import CF_BEACON_TOKEN, ga_snippet  # single source of truth for the IDs
from flatten_kutaisi import flatten

SRC = os.path.expanduser("~/projects/kutaisi-land")
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   "content", "kutaisi-project")
SKIP = {".git", ".gitignore", ".DS_Store"}

BEACON = ("<!-- Cloudflare Web Analytics --><script type='module' "
          "src='https://static.cloudflareinsights.com/beacon.min.js' "
          f"data-cf-beacon='{{\"token\": \"{CF_BEACON_TOKEN}\"}}'>"
          "</script><!-- End Cloudflare Web Analytics -->")

# The way back to the main site. The page's own section links and language
# switch add steps to the browser history, so the script counts them (d) and
# steps over all of them at once: the visitor lands on the very spot they left.
# Without a page of ours to return to, the plain link opens the homepage. On
# phones the top bar was already wider than the screen; it is tightened here so
# that the arrow and the contact button both fit.
BACK_CSS = """<style>
@view-transition{navigation:auto}
::view-transition-old(root),::view-transition-new(root){animation-duration:.28s}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
#back{display:grid;place-items:center;flex:none;width:34px;height:34px;margin-right:-4px;background:var(--color-text);color:var(--color-bg)!important}
#back svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}
#back:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
@media(hover:hover){#back:hover{background:var(--color-accent)}}
@media(max-width:700px){
header>div{padding:10px 14px!important;gap:14px!important}
header nav{display:none!important}
#back{width:38px;height:38px;margin-right:0}
header>div>div{margin-left:auto}
}
@media(max-width:440px){
header>div{gap:10px!important}
header>div>div{gap:7px!important}
header>div>a:not(#back):not(.btn){font-size:12.5px!important;gap:6px!important}
header .btn{padding-left:11px;padding-right:11px;font-size:12.5px}
}
@media(max-width:374px){header>div>a:not(#back):not(.btn) svg{display:none}header>div{padding:10px!important;gap:8px!important}header>div>a:not(#back):not(.btn),header .btn{font-size:11.5px!important}header .btn{padding-left:8px;padding-right:8px}header>div>div{font-size:11px!important}}
</style>
"""
BACK = """
      <a id="back" href="{home}" title="Kurdiani Architects" aria-label="{label}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H2.5M7 3 2 8l5 5"/></svg></a>"""
BACK_JS = """<script>
(function () {
  var a = document.getElementById('back'), H = history, M = sessionStorage, R = document.referrer, O = location.origin + '/', K = O + 'kutaisi-project/', d;
  try {
    if (H.state && H.state.d >= 0) d = H.state.d;
    else if (R.indexOf(K) === 0 && M.kpFrom) d = +M.kpD + 1;
    else { d = 0; if (R.indexOf(O) === 0 && R.indexOf(K) !== 0) M.kpFrom = R; else M.removeItem('kpFrom'); }
    var mark = function () { H.replaceState({ d: d }, ''); M.kpD = d; };
    mark();
    addEventListener('hashchange', function () { d = H.state && H.state.d >= 0 ? H.state.d : d + 1; mark(); });
    addEventListener('pageshow', function () { M.kpD = d; });
    if (!M.kpFrom) return;
    a.href = M.kpFrom;
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || H.length < d + 2) return;
      e.preventDefault(); H.go(-d - 1);
    });
  } catch (e) {}
})();
</script>
"""
# The source styles everything inline, so these rules find their targets by the
# inline text itself. NEEDS is checked on every sync: if the source changes its
# wording, the sync stops instead of quietly losing the phone layout.
NEEDS = ("max-width:1240px", "minmax(360px", "minmax(320px", "minmax(160px", "min-width:300px", "height:280px", "<thead")
PHONE_CSS = """<style>
@media(max-width:700px){
[style*="max-width:1240px"]:not([style*="padding:14px"]){padding-left:22px!important;padding-right:22px!important}
[style*="minmax(360px"],[style*="minmax(320px"]{grid-template-columns:minmax(0,1fr)!important}
[style*="min-width:300px"]{min-width:0!important}
h1{font-size:min(40px,10vw)!important}
[style*="height:280px"],[style*="height:280px"]+div{gap:12px!important}
[style*="height:280px"] span{font-size:min(15px,3.7vw)!important;white-space:nowrap}
.stack,.stack tbody,.stack tr{display:block}
.stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.stack tr{padding:14px 0;border-bottom:1px solid var(--color-divider)}
.stack td{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:14px;padding:3px 0!important;border:0!important}
.stack td:first-child{display:block;padding-bottom:6px!important;font-size:17px}
.stack td[data-l]::before{content:attr(data-l);color:color-mix(in srgb,var(--color-text) 60%,transparent);font-weight:400}
.stack tr[style*="background"]{margin:0 -22px;padding-left:22px;padding-right:22px}
}
/* five figures, two across: the last one, this plot, takes the full row */
@media(min-width:361px) and (max-width:700px){
[style*="minmax(160px"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}
[style*="minmax(160px"]>:last-child{grid-column:1/-1}
}
@media(max-width:374px){table td{font-size:13.5px;overflow-wrap:anywhere;hyphens:auto}}
</style>
"""


def stack(m):
    """A table with a heading row: give every cell its column's name, so that a
    phone can show each row as a small labelled entry."""
    table = m.group(0)
    if "<thead" not in table:
        return table
    names = [re.sub(r"<[^>]+>", "", h).strip() for h in re.findall(r"<th\b[^>]*>(.*?)</th>", table, re.S)]

    def row(tr):
        left = iter(names)
        next(left)                                   # the first cell is the entry's title
        head, *cells = re.split(r"(?=<td\b)", tr.group(0))[1:]
        assert len(cells) == len(names) - 1, tr.group(0)
        return "".join([tr.group(0)[:tr.group(0).index("<td")], head]
                       + [c.replace("<td", f'<td data-l="{name}"', 1) for c, name in zip(cells, left)])
    body = table.index("<tbody")
    table = table[:body] + re.sub(r"<tr\b.*?</tr>", row, table[body:], flags=re.S)
    return table.replace('<table class="table"', '<table class="table stack"', 1)


EDITIONS = {"": ("/en/", "Back to Kurdiani Architects"),
            "ge": ("/", "უკან — Kurdiani Architects"),
            "ru": ("/ru/", "Назад — Kurdiani Architects")}

# built next to the old copy and swapped in at the end, so that a sync that
# stops half-way leaves the published page as it was
NEW = DST + ".new"
if os.path.isdir(NEW):
    shutil.rmtree(NEW)

written = {}
for root, dirs, files in os.walk(SRC):
    dirs[:] = [d for d in dirs if d not in SKIP]
    for name in files:
        if name in SKIP:
            continue
        src = os.path.join(root, name)
        rel = os.path.relpath(src, SRC)
        dst = os.path.join(NEW, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if name.endswith(".html"):
            # language editions sit one level down and reach up for the assets
            sub = os.path.dirname(rel)
            depth = len(sub.split(os.sep)) if sub else 0
            text, assets = flatten(open(src, encoding="utf-8").read(), "../" * depth)
            text = text.replace("aseveryn.github.io/kutaisi-land",
                                "kurdiani.ge/kutaisi-project")
            assert text.count("</body>") == 1, src
            home, label = EDITIONS[sub]
            text, n = re.subn(r"(<header [^>]*>\s*<div [^>]*>)",
                              lambda m: m.group(1) + BACK.format(home=home, label=label), text)
            assert n == 1, src
            assert text.count("</head>") == 1, src
            assert all(x in text for x in NEEDS), src
            text = re.sub(r"<table\b.*?</table>", stack, text, flags=re.S)
            assert text.count('class="table stack"') == 1, src
            text = text.replace("</head>", BACK_CSS + PHONE_CSS + "</head>")
            text = text.replace("</body>", BACK_JS + BEACON + "\n</body>")
            if ga_snippet():
                assert text.count("</head>") == 1, src
                text = text.replace("</head>", ga_snippet() + "\n</head>")
            open(dst, "w", encoding="utf-8").write(text)
            print(f"flattened  {rel}  ({len(text)//1024} KB)")
            for arel, data in assets.items():          # shared; identical bytes
                if arel in written:
                    continue
                apath = os.path.join(NEW, arel)
                os.makedirs(os.path.dirname(apath), exist_ok=True)
                open(apath, "wb").write(data)
                written[arel] = len(data)
        else:
            shutil.copy2(src, dst)
            print(f"copied     {rel}")

if os.path.isdir(DST):
    shutil.rmtree(DST)
os.rename(NEW, DST)

total = sum(written.values())
print(f"\nassets: {len(written)} files, {total/1024/1024:.2f} MB "
      f"(fetched on demand; 7 of 8 images lazy-loaded)")
