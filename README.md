# Dobromir Iliev

[Explore the skill tree](https://dobromiriiliev.github.io/) · [Browse the index](https://dobromiriiliev.github.io/#work) · [Read the résumé](https://dobromiriiliev.github.io/Dobromir-Iliev-Resume.pdf)

[![Interactive skill tree with six branches around the Little Lab portrait](docs/preview.png)](https://dobromiriiliev.github.io/)

Click a field to open its projects, or choose a project to follow related work. The dotted paths connect projects across fields. Green checks record which entries you have explored on this device. You can reset them under **About**.

Drag to turn the map. Use the scroll wheel or pinch to zoom. Shift-drag pans. The arrow keys rotate the map, `+` and `-` zoom, `0` resets the view, `/` opens search and Escape closes details. On a small screen, start with one of the six field icons or use **Work** for the complete list.

## How it works

The map projects 3D positions with Three.js, draws paths on a canvas and keeps every destination accessible as a link. The original Little Lab portrait and wordmark appear alongside inked field symbols and project sprites drawn from pixel grids. All assets are served locally. No account or analytics service is required. The visual navigation takes inspiration from [Anish Goyal’s mindmap](https://anishgoyal.com/graph/).

## Building the site and résumé

GitHub Pages serves `docs/` from `main`. Python 3.13 and Chrome were used for the build and browser tests.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-test.txt
.venv/bin/python tools/build.py
.venv/bin/python tools/test_portfolio.py --preview
.venv/bin/python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local site](http://127.0.0.1:8000/). The static HTML includes a text index for readers with scripting disabled.

* Edit public facts, dates, source links and relationships in `tools/catalog.py`. Both the site and the profile README use these entries. The one-page résumé in `tools/resume.py` uses the same dates and project keys with shorter descriptions.
* The positions of the six fields and their four entries each live in `docs/graph.js`. Their artwork is in `docs/sprites.js`. Keep the layout and sprites in sync if adding a field.
* To update the GitHub profile too, check out the profile repository in the adjacent folder `../dobromiriiliev`, then run `.venv/bin/python tools/build.py --profile ../dobromiriiliev`. This updates that checkout's README and the forwarding page for the previous portfolio URL. Run the tests again and review both diffs before pushing.
* The tests check the PDF, project navigation, search, keyboard controls, mobile views and local progress. To check a deployment, run `.venv/bin/python tools/test_portfolio.py https://dobromiriiliev.github.io/`.

The Three.js and font license files are in [docs/assets](docs/assets/).
