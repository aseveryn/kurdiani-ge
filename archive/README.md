# Projects taken off the site

Each folder in `projects/` is complete: photos, videos, cover, ink drawing and
`project.md` with the texts in Georgian, Russian and English. `build.py` does
not read this folder and GitHub Pages does not serve it.

On 2026-12-26 the owner cut the portfolio to the 11 strongest projects; these
18 were taken off that day. The hotel “Wave” in Kobuleti came
back on 2026-12-27, then the CGC renovation, the Iraqi embassy, the hotel in
Bakuriani, the café on Eliava Street and the villa at Lisi Lake. The villa at Lisi
Lake went back the same day, with its new pictures and its story in three languages
(`story.*.txt`), so 13 are left here. The architect agreed; he says the house was finished
about 2015–16.

## Bring one back

1. `git mv archive/projects/<slug> content/projects/<slug>`
2. Delete the line with `<slug>` from `SLUG_REDIRECTS` in `build.py`
   (otherwise the page stays a redirect to the projects page).
3. `python3 build.py`, look at it locally, commit `content/`, `archive/`,
   `docs/` and `build.py`, push.

Three things on the home page were tied to retired projects. The café on Eliava
Street stood in `HOME_WORK` (build.py) as `"r6", "50vw"`; the Yezidi
centre has its place now (Argo had it for a day). The text about
foreign clients (`content/home/intro.*.html`) linked to the two villas in
Krtsanisi, and the long drawing above the services linked to the hotel in
Bakuriani. The drawing is now its own file, `content/home/elevation.png`.

## photos/

`photos/<slug>/` holds the earlier pictures of projects that are still on the site
(2026-12-26: Savaneti, Aleksidze, the Yezidi centre, the polyclinic, Argo, CGC and
Tornado, 2026-12-27: Wave, the CGC renovation, the Iraqi
embassy, Bakuriani, the café on Eliava Street and the villa at Lisi Lake (itself in `projects/` now), the clips of Aleksidze, CGC, Tornado, Wave and Bakuriani, the old cover of the Sagarejo
house). The pictures shown now were made
from them in `~/projects/sagarejo-house/kurdiani-photos/`. To go back: copy them to
`content/projects/<slug>/images/`, set `lead:` and `cover.jpg`, run `drawings.py <slug>`
and `build.py`.
