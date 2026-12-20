# Dobromir Iliev

[Explore the skill tree](https://dobromiriiliev.github.io/) · [Browse the index](https://dobromiriiliev.github.io/#work) · [Read the résumé](https://dobromiriiliev.github.io/Dobromir-Iliev-Resume.pdf)

[![Interactive Web 2003 skill tree in the Dobi Central window](docs/preview.png)](https://dobromiriiliev.github.io/)

The desktop comes from my Dobi Central app. Its original pixel art frames a 3D skill tree inspired by the Web 2003 scenes in my Soundings Math editor. The idea of exploring related projects through a graph came from [Anish Goyal’s mindmap](https://anishgoyal.com/graph/).

Open a field to see its projects and skills. Hover over any icon to trace the connections, then select a project to read what I built. Choose a skill such as [simulation](https://dobromiriiliev.github.io/#skill-simulation) to see where else I used it. The [skill index](https://dobromiriiliev.github.io/#skill-index) lists every skill by name.

Colored folders represent fields. Pixel icons represent projects and roles. Gold diamonds mark skills shared across projects, and small colored dots mark skills used once. Solid lines show field membership and skill use. Dashed lines follow the related work listed for each project.

Drag a node to move it, drag the background to pan and use the wheel or pinch to zoom. Select 3D to orbit the same network. The arrow keys move the view, `+` and `-` adjust zoom, `0` fits the network, `/` opens search and Escape leaves a panel. Favorites and recent views stay in the visitor’s browser. The site serves its own assets without analytics.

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
* `docs/graph.js` creates one node per field, project and distinct skill. It merges reciprocal related-work links. Starting positions for fields and projects live in `anchors`. Skill positions depend on the projects that use them. Three.js handles 3D transforms, SVG draws edges and HTML links provide keyboard navigation. The pixel icons in `docs/ui.js` refer to 32-pixel columns in `docs/assets/icons.png`.
* To update the GitHub profile too, check out the profile repository in the adjacent folder `../dobromiriiliev`, then run `.venv/bin/python tools/build.py --profile ../dobromiriiliev`. This updates that checkout's README and the forwarding page for the previous portfolio URL. Run the tests again and review both diffs before pushing.
* The tests check the PDF, project navigation, search, keyboard controls, mobile views and saved favorites. To check a deployment, run `.venv/bin/python tools/test_portfolio.py https://dobromiriiliev.github.io/`.

The Three.js and font license files are in [docs/assets](docs/assets/).
