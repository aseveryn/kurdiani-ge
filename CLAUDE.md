# kurdiani.ge — static portfolio site

Portfolio site for **Kurdiani Architects** (architect Paata Kurdiani),
hosted on GitHub Pages at `kurdiani.ge`. Dark-theme portfolio: a landing
page (portrait, intro, figures, the nine newest projects, services), a
Projects page with every cover, one page per project, and an About page.
Contact details sit in a site-wide footer; Call / WhatsApp / Messenger
buttons in the header, the hero and the footer.

## Repo layout

```
content/
  projects/<slug>/
    project.md      # frontmatter: title, title_ka, title_ru, year, order, layout
    cover.jpg       # cover image for the project tiles (shown cropped to 10:7)
    images/NN.jpg   # project photos, displayed in filename order
    videos/NN.mp4   # optional videos
  about/
    about.<lang>.html   # About page copy, one file per language
    portrait.jpg        # studio portrait
  footer.<lang>.html    # footer contact block, one file per language
  kutaisi-project/  # self-contained Kutaisi land-sale page, sourced from the
                    # separate ~/projects/kutaisi-land repo. Refresh it with
                    # `python3 sync_kutaisi.py` (rewrites URLs + injects the
                    # analytics beacon), then rebuild. Language folders are
                    # /, ge/, ru/ — hence KUTAISI_PATHS in build.py. The brass
                    # "Kutaisi Project" header pill links to it. The source
                    # repo's own GitHub Pages is disabled — this is the only
                    # live copy.
  sagarejo-villa/   # self-contained 3D presentation of the Sagarejo house,
                    # copied from ~/projects/sagarejo-house/site. Refresh it
                    # with `python3 sync_sagarejo.py`, then rebuild. Served at
                    # /sagarejo-villa/, noindex and not in the sitemap; its tile is
                    # content/projects/sagarejo-villa (`link:` in project.md opens
                    # that page instead of generating a project page).
assets/             # css / js / fonts, copied verbatim into the build
build.py            # static site generator (Python 3 + Pillow), writes docs/
docs/               # GENERATED output, served by GitHub Pages — do not edit by hand
```

## Languages

Three: **Georgian (`ka`) is the default and is served at `/`**, Russian at
`/ru/`, English at `/en/`. Add one by extending `LANGS` and `STRINGS` in
build.py plus the matching `content/**/*.<lang>.html` files.

Anything untranslated **falls back to English** — a project with no
`title_ka` shows its English title rather than breaking the build. UI
strings live in `STRINGS` in build.py; page copy lives in the per-language
content files.

The Georgian and Russian text was drafted during the build and has not yet
been reviewed by a native speaker — if the user reports awkward wording,
edit the content files rather than assuming the build is wrong.

Fonts: Jost (text) and Cormorant Garamond (display) cover Latin and
Cyrillic as separate subsets loaded per `unicode-range`. Neither covers Georgian, so Noto Sans
Georgian and Noto Serif Georgian sit next in the `:root` stacks and the
browser picks them per glyph. Preserve that ordering.

## How to add a new project (the common request)

1. The user drops photos into `content/projects/<new-slug>/images/`
   (or gives files to copy there). Name them `01.jpg`, `02.jpg`, … in the
   order they should appear; rename/renumber if needed.
2. Create `content/projects/<new-slug>/project.md`:

   ```
   ---
   title: Villa in Example, Tbilisi, Georgia
   year: 2026
   order: 0
   ---
   Optional description text shown under the title.
   ```

   The grid sorts by `year`, newest first (a range like `2015–2018`
   sorts by its end); `order` only breaks ties within the same year
   (lower = earlier). To retire a project, `git rm` its content dir and
   docs/img dir and add its slug to `SLUG_REDIRECTS` in build.py so the
   old URL keeps working.
3. Cover: copy the best image to `content/projects/<new-slug>/cover.jpg`
   (it is displayed center-cropped to 10:7; pre-crop with Pillow if the
   user wants specific framing).
4. `layout:` is only needed when mixing module types, tokens in display
   order: `grid:1-8` (justified grid of images 1..8), `full:9` (image 9
   full-width), `video:1` (videos/01.mp4 centered). Omit for a plain grid
   of all images.
5. Build: `python3 build.py` (incremental; `--clean` for full rebuild).
6. Preview: `cd docs && python3 -m http.server 8765`, check
   `http://localhost:8765/<new-slug>/` and the home grid.
7. Deploy: commit `content/` + `docs/` and push to `main`. GitHub Pages
   serves `docs/` on the main branch — live within a couple of minutes.

## Design fidelity notes (do not "improve" without being asked)

The current design is a "printed monograph" redesign (commit 1c88c5c);
its reasoning is in the comments of `assets/css/main.css`.

- Palette, all AA on the background: warm ink `#171613`, bone text
  `#f2eee4`, muted `#a9a296`, dim `#8d877b`. Brass `#c08f4f` is the only
  colour and is kept to small marks — section rules, the 01–04 numerals,
  the figures, the nav tick, the Kutaisi pill and the one filled Call
  button.
- One content column, `--col: 1120px`, shared by header, footer, titles
  and every section (inside a 1600px container). The hamburger takes over
  at ≤1220px because the Georgian nav needs ~1120px.
- Type: Jost (variable) for text, Cormorant Garamond 600 for display;
  Georgian falls through to Noto Sans / Noto Serif Georgian. All six
  files are self-hosted woff2 in `assets/fonts/`.
- Project tiles (home selection and Projects page): 3 columns, 2 at
  ≤932px, 1 at ≤540px; covers cropped 10:7. On pointer devices they rest
  near-greyscale and return to colour on hover; touch screens get colour.
- Project page: H1 in Cormorant at clamp(40px, 5vw, 62px) under a brass
  rule; justified image grid with 8px gutters (item padding 4px,
  container margin -4px, modules padding 0 16px).
- Project grid items use **percentage base widths + flex-grow ∝ aspect
  ratio** so row grouping stays identical at every viewport width —
  do not switch to px bases. `grid_shares()` in build.py relies on this to
  work out each image's display width for its `sizes` attribute; if the
  grid CSS changes, change it too.
- A fixed grain overlay, a warm glow behind the hero and a staggered hero
  entrance are part of the look. Their fades start at opacity 0.01, not
  0, on purpose: Chrome counts nothing at 0 as painted, which pushed the
  measured first paint from 0.12s to 0.9s.
- Copy fixes applied and approved: brand spelled "kurdiani architects"
  (previously "architechts"), phone (+995) 599 50 59 71 (previously
  (+599) 995…). Keep these.

## Images

`build.py` generates 600/1200/native(≤1920) JPEG derivatives per image and
640/1280 cover crops into `docs/img/<slug>/`, each with an AVIF twin
(`.avif`, quality 60 — the same PSNR as the JPEGs at about half the size).
Pages wrap every image in `<picture>`: browsers that read AVIF take the
twin, the rest the JPEG. Social previews, structured data, the lightbox
and video posters use the JPEGs. Masters in `content/` are kept ≤1920px.
Derivatives regenerate only when the master is newer — safe to run the
build repeatedly. The first build after adding many images takes minutes,
because AVIF encoding is slow.

## Hosting / DNS

GitHub Pages serves `docs/` from `main` with `docs/CNAME` = kurdiani.ge.

DNS chain: **registrator.ge** (registrar; NS changes there require a
verification code sent to Paata's phone and email) → **Cloudflare** free
zone → **GitHub Pages** apex A records 185.199.108–111.153 plus a `www`
CNAME to `aseveryn.github.io`. All Cloudflare records must stay **DNS only
/ gray cloud** — proxying them blocks GitHub's TLS certificate issuance.

The same GitHub account also serves ksk.ge from a separate repo; Pages
routes by hostname, so the domains do not interact.
