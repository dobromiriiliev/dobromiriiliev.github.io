# Dobromir Iliev

[Personal website](https://dobromiriiliev.github.io/) · [Explore the skill tree](https://dobromiriiliev.github.io/#tree) · [Browse the index](https://dobromiriiliev.github.io/#work) · [Read the résumé](https://dobromiriiliev.github.io/Dobromir-Iliev-Resume.pdf)

[![AtlasFS branching from the skill tree](docs/preview.png)](https://dobromiriiliev.github.io/#cs1332?topic=cs1332-2&project=atlasfs)

The [personal site](https://dobromiriiliev.github.io/) brings my research, experience, writeups, study notes and projects together. The workbench lets visitors change a row in a system of equations, follow a skill across projects, turn a mathematical surface and reroute a file read across replicas. The desktop comes from my Dobi Central app. Open a project to grow a working model from its node. Each model keeps its own controls and shares the tree’s camera. Drag any model to turn the whole tree. [Replay the seven experiments in Q-Scope](https://dobromiriiliev.github.io/#project-qscope), [switch replicas off in AtlasFS](https://dobromiriiliev.github.io/#project-atlasfs) or [turn a pair of cross sections in Soundings Math](https://dobromiriiliev.github.io/#project-soundings-math). Model settings follow you from a branch to the project page. Drag a model to turn it or focus it with Tab and use the arrow keys. [Anish Goyal’s mindmap](https://anishgoyal.com/graph/) inspired the links between notes, projects and skills.

## Course paths

Each branch connects ideas from courses I’ve taken at Georgia Tech. The lines group related ideas and the examples include independent work. Open a course, choose one or more concepts to grow their projects, then open projects to see their skills. Each branch grows from its parent. Existing nodes keep their coordinates as you explore. A project or skill shared by multiple branches appears once. Circles represent concepts, squares represent projects and diamonds represent skills. The highlighted path stays visible while you rotate. Select a step above the tree to center on it without closing any branches. Select a skill to reveal related projects. Select a course again to close just that branch. The URL preserves the comparison.

Click a node and drag anywhere on the map to orbit that node. Shift-drag, use two fingers or select **Pan** to move the view. Scroll over a node or pinch to zoom. Arrow keys pan, Shift with the arrows rotates, and Home restores the original camera. **Fit** or **0** frames every branch. **Focus** moves in on the selected branch. After you move the view yourself, opening more nodes preserves your view.

The tree opens in **3D**. Each branch grows from the node you select, with separate depths for the center, paths, courses, concepts, projects and skills. The ring marks the center of rotation. Lines curve around labels. At a crossing, the line with a small gap goes behind the other line. Hover or use Tab to bring a path to the front. Switch off **3D** for a flat map. With reduced motion enabled, the branches appear immediately. On the full network the planes represent fields, projects, shared skills and skills specific to one project.

The branching layout takes inspiration from [Cookie Clicker’s Ascension tree](https://cookieclicker.wiki.gg/wiki/Ascension). The [full network](https://dobromiriiliev.github.io/#network) also supports 3D rotation.

## Automatic publishing

The [catalog workflow](.github/workflows/portfolio.yml) checks public repositories hourly at minute 13. It includes original, nonempty, active public projects owned by this account. It skips forks, the portfolio infrastructure and repositories with the `portfolio-hide` topic. Add that topic before making a repository public to exclude it from the first scan. Public names and links can persist in Git history even after removal from the current pages.

The importer uses the repository number, public name, creation date, last push date, primary language and recognized topics. It never checks out project code or imports arbitrary prose. Topics in [discover.py](tools/discover.py) assign a concept. For example, `machine-learning` points to MATH 3740 and `simulation` to CS 2740. Without a recognized topic a project goes into Software design. New discoveries update the homepage, course examples, full network, project and skill indexes, [profile source](docs/github-profile.md), preview and PDF. The one-page PDF highlights the latest automatically indexed project by creation date and links to the complete list. Handwritten accomplishments remain curated.

The first Featured card on [LinkedIn](https://www.linkedin.com/in/dobiiliev/) points to [Latest public projects](https://dobromiriiliev.github.io/share/latest.html). This address stays the same. Its destination lists the eligible repositories by creation date and shows the date of the most recent push in UTC. Each project leads to its source, project page and skill tree. The GitHub Actions run summary includes draft fields for new or renamed projects. LinkedIn hosts the card itself. These jobs never log in to LinkedIn, post to the feed or rewrite the native Projects section.

The [profile workflow](https://github.com/dobromiriiliev/dobromiriiliev/blob/main/.github/workflows/profile.yml) checks the deployed profile against the site repository hourly at minute 38. Each workflow writes only to its own repository. The site explicitly requests a [Pages build](https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build) after a generated commit. Both workflows support manual runs. GitHub may delay schedules and [disable them after 60 days without repository activity](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

Edit the public GitHub landing page in `profile()` in [tools/build.py](tools/build.py). The profile workflow replaces the account README with the generated [profile](docs/github-profile.md). Its banner uses the saddle, wave interference and Möbius scenes from Soundings Math. To update it after changing those scenes, run `python tools/profile_art.py` before building and commit the exported [graphic](docs/assets/soundings-profile.png) alongside the generated profile.

For a local rebuild, run `python tools/discover.py` before `python tools/build.py` to refresh the public inventory. Use `python tools/test_sync.py` to check automatic addition, renames, removals and privacy rules in a temporary copy. The paths, concept explanations and examples live in [curriculum.py](tools/curriculum.py).

## Full network


Open a field to see its projects and skills. Hover over any node to trace the connections, then select a project to read what I built. Choose a skill such as [simulation](https://dobromiriiliev.github.io/#skill-simulation) to see where else I used it. The [skill index](https://dobromiriiliev.github.io/#skill-index) lists every skill by name.

Large rings represent fields. Squares represent projects and roles. Gold diamonds mark skills shared across projects, and small colored dots mark skills used once. Solid lines show field membership and skill use. Dashed lines follow the related work listed for each project.

Drag to rotate the network. Use the wheel or pinch to zoom. Switch off 3D to move individual nodes or pan the background. The arrow keys move the view, `+` and `-` adjust zoom, `0` fits the network, `/` opens search and Escape leaves a panel. Favorites and recent views stay in the visitor’s browser. The site serves its own assets without analytics.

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

* The writeups, project details, worked examples, skill explanations and reasons for cross-links live in `tools/fieldnotes.py`. Interactive figures live in `docs/figures.js`.
* The personal page templates live in `tools/home.py`. Edit notes and their example mappings in `tools/topics.py`. The map layout, camera and growth animation live in `docs/garden.js`. The path finder in `docs/routes.js` reserves space for each caption and medal before routing the connections. The branch state and shared nodes are computed by `docs/tree.js`.
* Edit public facts, dates, source links and relationships in `tools/catalog.py`. Both the site and the profile README use these entries. The one-page résumé in `tools/resume.py` uses the same dates and project keys with shorter descriptions.
* `docs/graph.js` creates one node per field, project and distinct skill. It merges reciprocal related-work links. Starting positions for fields and projects live in `anchors`. Skill positions depend on the projects that use them. Three.js handles 3D transforms, SVG draws edges and HTML links provide keyboard navigation.
* `docs/studio.js` projects each example with Three.js, including twelve parameterized Soundings Math scenes. `docs/experiments.js` contains the individual project models. The Q-Scope replay uses its public results. The remaining models use small illustrative inputs. New public repositories keep their normal tree connections and notes until a project-specific demo is added.
* To update the GitHub profile too, check out the profile repository in the adjacent folder `../dobromiriiliev`, then run `.venv/bin/python tools/build.py --profile ../dobromiriiliev`. This updates that checkout's README and the forwarding page for the previous portfolio URL. Run the tests again and review both diffs before pushing.
* The tests check the PDF, project navigation, search, keyboard controls, mobile views and saved favorites. To check a deployment, run `.venv/bin/python tools/test_portfolio.py https://dobromiriiliev.github.io/`.

The Three.js and font license files are in [docs/assets](docs/assets/).
