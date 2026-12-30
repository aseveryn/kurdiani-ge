# kurdiani.ge

Portfolio of **Kurdiani Architects** — the practice of architect Paata
Kurdiani in Tbilisi, Georgia. Residential, hotel, restaurant, public and
interior work, from a 1989 competition entry to the present.

Live at **[kurdiani.ge](https://kurdiani.ge)**.

## How it works

A small Python script turns the `content/` folder into a finished static
site in `docs/`, which GitHub Pages serves. No framework, no JavaScript
dependencies, nothing to pay for — Pillow is the only requirement. (Making
the drawing of a new project, `drawings.py`, also needs numpy and torch.)

```
content/projects/<slug>/
  project.md      title, year, display order, optional description
  cover.jpg       social preview image
  drawing.png     the project as an ink drawing, made by drawings.py
  story.<lang>.txt  the project told in chapters, instead of the plain
                  description and gallery (format: read_story in build.py)
  images/         project photographs, shown in filename order
  videos/         optional video
```

Each project gets its own page with a justified image grid and a lightbox;
the home page shows a chosen eight, and the Projects page all of them. Every
building appears first as a drawing and then turns into its photograph.

What the studio is working on now is content/home/now/now.<lang>.txt with a picture
beside it (format: home_now in build.py). Move the stage number when a project goes on.

The page "How we work" is content/how-we-work/page.<lang>.txt (format: read_how in
build.py; its growing house: way in schemes.py). A `[? ...]` in it is an answer still
missing: the page stays out of search engines until the last one is gone.

The pages about hotels (/hotel-design/), apartment buildings (/apartment-building-design/)
and the price (/architect-fees/) are the folders of the same names in content/, story.<lang>.txt written like the story
of a project (render_guide in build.py). They repeat facts of the projects and of "How we
work" (times, price; the price also in render_guide): change them everywhere.

## Working on the site

```sh
python3 drawings.py <slug>                # draw a new project, once
python3 schemes.py                        # line drawings used in the stories
                                          # (some move: assets/js/wave.js, moves.js)
python3 build.py                          # regenerate docs/ (incremental)
cd docs && python3 -m http.server 8765    # preview at localhost:8765
```

Adding a project means creating one folder under `content/projects/`,
running the build, and pushing — Pages redeploys on its own. Image
derivatives are generated automatically and only rebuilt when a source
image changes.

`CLAUDE.md` documents the content model, the layout options for mixing
grids, full-width images and video, and the design constraints to preserve.
