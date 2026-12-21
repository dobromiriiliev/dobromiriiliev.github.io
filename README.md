# Dobromir Iliev · Engineering portfolio

I study computer science at Georgia Tech and build scientific software and distributed systems. Explore my research at GTRI, my internships at IBM and Sandia, and the [projects](https://dobromiriiliev.github.io/#projects) behind my résumé.

[**Open portfolio**](https://dobromiriiliev.github.io/) · [Résumé](https://dobromiriiliev.github.io/Dobromir-Iliev-Resume.pdf) · [Experience](https://dobromiriiliev.github.io/#experience) · [Research](https://dobromiriiliev.github.io/#research) · [LinkedIn](https://www.linkedin.com/in/dobiiliev/)

I built a [Python generator](tools/build.py) that publishes the site, my [GitHub profile](https://github.com/dobromiriiliev) and a one-page résumé from a shared catalog. The [3D skill tree](https://dobromiriiliev.github.io/#tree) lets you trace a course concept to the code that uses it.

[![Portfolio overview showing experience at GTRI, IBM and Sandia beside a list of projects](docs/preview.png)](https://dobromiriiliev.github.io/)

## Explore the work

| Project | What to try | Evidence |
| --- | --- | --- |
| [Q-Scope](https://dobromiriiliev.github.io/#project-qscope) | Replay seven measurements in a four-qubit simulation. | [My contribution](https://github.com/dobromiriiliev/qscope/blob/main/TEAM.md) |
| [AtlasFS](https://dobromiriiliev.github.io/#project-atlasfs) | Take a storage node offline and follow the retry. | [Replica model](https://dobromiriiliev.github.io/#cs1332?topic=cs1332-2&project=atlasfs) |
| [Zebrafish propulsion](https://dobromiriiliev.github.io/#project-zebrafish) | Follow a neural signal to a motor command. | [IEEE paper](https://doi.org/10.1109/UT61067.2025.10947443) |
| [Soundings Math](https://dobromiriiliev.github.io/#project-soundings-math) | Rotate a saddle and compare its cross sections. | [Interactive lab](https://dobromiriiliev.github.io/#writeups) |
| [Dobi Atlas](https://dobromiriiliev.github.io/share/dobi-atlas.html) | Choose a third vector and check the rank of the set. | [Extension source](https://github.com/dobromiriiliev/dobi-atlas) |

The Q-Scope replay uses [recorded results](https://github.com/dobromiriiliev/qscope). Other models use illustrative data. The [Lab](https://dobromiriiliev.github.io/#writeups) includes design notes and an interactive workbench.

## How the portfolio works

| Design goal | Implementation |
| --- | --- |
| Keep project details consistent | The [catalog](tools/catalog.py) supplies the website and résumé. The [overview and profile](tools/home.py) share the same experience and project lists. |
| Compare two course paths | The [tree layout](docs/garden.js) keeps open branches in place and shows shared skills once. The [routing code](docs/routes.js) keeps connections readable. |
| Make the demos accessible | The [browser tests](tools/test_portfolio.py) check keyboard controls and small screens. The [sync tests](tools/test_sync.py) cover projects that move or disappear. |

## Course paths

Open a course in the [3D skill tree](https://dobromiriiliev.github.io/#tree), select a concept and expand a project. Circles mark concepts, squares mark projects and diamonds mark skills. Expand a second branch to see shared projects and skills. The tree keeps one node for each shared item and leaves open branches in place. The URL saves the comparison.

| Action | Mouse or trackpad | Keyboard |
| --- | --- | --- |
| Rotate | Select a node and drag around it | Shift + arrow keys |
| Pan | Shift-drag or use two fingers | Arrow keys |
| Zoom | Scroll or pinch over a node | Use the zoom controls |
| Frame the tree | Choose **Fit** | **0** to fit or **Home** to reset |
| Trace a path | Hover over a node | Tab to the node |

The ring marks the center of rotation. A gap in a line shows where it passes behind another. **Focus** brings the selected branch closer. Turn off **3D** for a flat view. The tree respects reduced motion settings.

The desktop comes from my Dobi Central app. [Anish Goyal’s mindmap](https://anishgoyal.com/graph/) inspired the connections between notes and projects. [Cookie Clicker’s Ascension tree](https://cookieclicker.wiki.gg/wiki/Ascension) influenced the branching layout.

## Full network

The [full network](https://dobromiriiliev.github.io/#network) groups projects by field. Large rings mark fields, squares mark projects and gold diamonds mark skills used more than once. Dashed lines link related work. Select [simulation](https://dobromiriiliev.github.io/#skill-simulation) for an example, or open the [skill index](https://dobromiriiliev.github.io/#skill-index).

Drag to rotate, scroll to zoom or turn off 3D to move individual nodes. Use `/` to search, `0` to fit and Escape to close a panel. Favorites and recent views stay in the visitor’s browser. The site serves its own assets without analytics.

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

## Where to make changes

| Area | Source |
| --- | --- |
| Public facts, dates and project links | [Catalog](tools/catalog.py) · [Résumé](tools/resume.py) |
| Pages, notes and course examples | [Home](tools/home.py) · [Field notes](tools/fieldnotes.py) · [Topics](tools/topics.py) · [Curriculum](tools/curriculum.py) |
| Branches, camera and line routing | [Tree state](docs/tree.js) · [Layout and motion](docs/garden.js) · [Routes](docs/routes.js) |
| Interactive demonstrations | [Three.js scenes](docs/studio.js) · [Project models](docs/experiments.js) · [Figures](docs/figures.js) |
| Full network | [Graph layout and keyboard navigation](docs/graph.js) |

The tests cover the PDF, navigation, search, keyboard controls, mobile views and saved favorites. To check a deployment, run `.venv/bin/python tools/test_portfolio.py https://dobromiriiliev.github.io/`. The [assets directory](docs/assets/) includes the Three.js and font licenses.

## Automatic publishing

A public repository can appear in the project index, tree and [GitHub profile](https://github.com/dobromiriiliev) from one catalog entry. The [latest projects page](https://dobromiriiliev.github.io/share/latest.html) gives LinkedIn a stable link to the same work.

<details>
<summary>Discovery rules, privacy and publishing schedules</summary>

The [catalog workflow](.github/workflows/portfolio.yml) checks public repositories every 15 minutes. It includes original, nonempty, active public projects owned by this account. It skips forks, the portfolio infrastructure and repositories with the `portfolio-hide` topic. Add that topic before making a repository public to exclude it from the first scan. Public names and links can persist in Git history even after removal from the current pages.

The importer uses the repository number, public name, creation date, last push date, primary language and recognized topics. It never checks out project code or imports arbitrary prose. Topics in [discover.py](tools/discover.py) assign a concept. For example, `machine-learning` points to MATH 3740 and `simulation` to CS 2740. Without a recognized topic a project goes into Software design. New discoveries update the project index, course examples, full network and [profile index](docs/github-profile.md). The résumé links to the complete index. The overview and GitHub profile use the same curated project order, independent of the latest push.

The page linked from [LinkedIn](https://www.linkedin.com/in/dobiiliev/) lists the eligible repositories by creation date and shows the date of the most recent push in UTC. Each project leads to its source, project page and skill tree. The GitHub Actions run summary includes draft fields for new or renamed projects. LinkedIn hosts the card itself. These jobs never log in to LinkedIn, post to the feed or rewrite the native Projects section.

The [profile workflow](https://github.com/dobromiriiliev/dobromiriiliev/blob/main/.github/workflows/profile.yml) checks the deployed profile against the site repository hourly at minute 38. Each workflow writes only to its own repository. The site explicitly requests a [Pages build](https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build) after a generated commit. Both workflows support manual runs. GitHub may delay schedules and [disable them after 60 days without repository activity](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

</details>

<details>
<summary>Refresh the catalog and profile locally</summary>

Edit the GitHub profile in `profile()` in [tools/build.py](tools/build.py). The profile workflow merges the [published Markdown](docs/github-profile.md) with manual changes. Update `selected_projects()` in [tools/home.py](tools/home.py) to change the work samples on both surfaces. The [design journal](design/PORTFOLIO.md) covers typography, navigation and reading order.

For a local rebuild, run `python tools/discover.py` before `python tools/build.py` to refresh the public inventory. Use `python tools/test_sync.py` to check automatic addition, renames, removals and privacy rules in a temporary copy. The paths, concept explanations and examples live in [curriculum.py](tools/curriculum.py).

To update the GitHub profile too, check out the profile repository in the adjacent folder `../dobromiriiliev`, then run `.venv/bin/python tools/build.py --profile ../dobromiriiliev`. This updates that checkout's README and the forwarding page for the previous portfolio URL. Run the tests again and review both diffs before pushing.

</details>

<!-- dobi-readme:v2 16a4004268a21ea2d9e15ae805b9b2cce08206bd 08c9c3e0a9139c40e2ac008b71e8d60b3898370284e19446263626a4be4b4de8 -->

## Feature walkthrough

Follow the keyed lookup concept in CS 1332 to AtlasFS, then select C++. The tree shows where else I used that skill without closing the branch you started from.

[Tree state](docs/tree.js) · [Project catalog](tools/catalog.py) · [Graph layout](docs/graph.js) · [Portfolio](https://dobromiriiliev.github.io/)

[![The keyed lookup concept leads to AtlasFS. Expanding its C++ skill brings related projects into the same view.](docs/visuals/feature-guide.svg)](docs/tree.js)

Several paths can lead to one project. The tree keeps one project node and remembers each of its visible parents.

### How it works

**Build the branch** · The tree collects examples from open concepts. Expanding a project adds its skills, and selecting a skill brings in related projects.

**Share the view** · The URL records the open courses, topics, projects and selected skill so that a link can reopen the same branch.

<!-- /dobi-readme -->
