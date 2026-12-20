"""Build the public pages, résumé and GitHub profile together."""

import argparse, json, html, re
from pathlib import Path
from catalog import (
    BRANCHES,
    PUBLIC_WORK,
    ITEMS,
    ACCOUNT,
    NAME,
    GH,
    PAPER,
    PAPER_TITLE,
    PDF,
    WEB,
    DEGREE,
    SCHOOL,
    YEAR,
    LINKEDIN,
    BIO,
)

from curriculum import PATHS, COURSES
from home import make_home, latest
from fieldnotes import SKILLS

TOOL = Path(__file__).resolve().parent
ROOT = TOOL.parent
DOCS = ROOT / "docs"


def verify():
    assert len(BRANCHES) == 6
    assert sum(len(b["items"]) for b in BRANCHES) == len(ITEMS)
    ids = (
        list(ITEMS)
        + [b["id"] for b in BRANCHES]
        + ["work", "tree", "about", "favorites", "skill-index", "network"]
        + list(COURSES)
    )
    assert len(ids) == len(set(ids))
    assert {s for i in ITEMS.values() if not i.get("auto") for s in i["skills"]} == set(
        SKILLS
    )
    examples = {k for c in COURSES.values() for k in c["examples"]}
    assert examples == set(ITEMS)
    assert sum(len(p["courses"]) for p in PATHS) == len(COURSES)
    assert all(c["examples"] for c in COURSES.values())

    topics = [t for c in COURSES.values() for t in c["topics"]]
    assert len(topics) == len({t["id"] for t in topics})
    for c in COURSES.values():
        assert {i for t in c["topics"] for i in t["examples"]} == set(c["examples"])
    for b in BRANCHES:
        assert b["items"]
        for i in b["items"]:
            assert i["skills"] and len(set(i["skills"])) == len(i["skills"])
            assert set(i["related"]) <= ITEMS.keys()
            assert i["id"] not in i["related"]
            for _, link in i["links"]:
                assert link.startswith("https://")


def page():
    data = dict(
        branches=BRANCHES,
        glossary=SKILLS,
        paths=PATHS,
        github=GH,
        linkedin=LINKEDIN,
        pdf=PDF,
        bio=BIO,
        school=SCHOOL,
        degree=DEGREE,
        year=YEAR,
        paper=PAPER,
        paperTitle=PAPER_TITLE,
    )
    intro = f'<main class="wrap"><h1>{NAME}</h1><p>{BIO}</p><p><a href="{PDF}">Résumé</a> · <a href="{GH}">GitHub</a> · <a href="{LINKEDIN}">LinkedIn</a></p>'
    skills = {}

    def project_link(key):
        return f'<a href="#{key}">{html.escape(ITEMS[key]["short"])}</a>'

    intro += (
        '<section id="latest"><h2>Latest public projects</h2>'
        + latest(static=True)
        + "</section>"
    )
    intro += '<p><a href="#work">Project index</a> · <a href="#skill-index">Skill index</a></p><section id="work">'
    for path in PATHS:
        intro += f'<h2>{html.escape(path["title"])}</h2>'
        for course in path["courses"]:
            examples = " · ".join(project_link(key) for key in course["examples"])
            intro += f'<section id="{course["id"]}"><h3>{course["code"]} · {html.escape(course["title"])}</h3><p>{html.escape(course["idea"])}</p>{examples}</section>'
    for b in BRANCHES:
        intro += f'<h2 id="{b["id"]}">{html.escape(b["title"])}</h2>'
        for i in b["items"]:
            links = " · ".join(
                f'<a href="{html.escape(link)}">{html.escape(label)}</a>'
                for label, link in i["links"]
            )
            tags = []
            for skill in i["skills"]:
                key = "skill-" + re.sub(
                    "[^a-z0-9]+",
                    "-",
                    skill.lower().replace("+", "-plus").replace("#", "-sharp"),
                ).rstrip("-")
                entry = skills.setdefault(key, (skill, []))
                assert entry[0] == skill
                entry[1].append(project_link(i["id"]))
                tags.append(f'<a href="#{key}">{html.escape(skill)}</a>')
            related = " · ".join(project_link(key) for key in i["related"])
            intro += f'<article id="{i["id"]}"><h3>{html.escape(i["title"])}</h3><p>{html.escape(i["role"])}</p><p>{html.escape(i["summary"])} {html.escape(i["body"])}</p><p>{html.escape(i.get("example",""))}</p>{links}<p><b>Skills</b> {" · ".join(tags)}</p><p><b>Related work</b> {related}</p></article>'
    intro += '</section><h2 id="skill-index">Skill index</h2>'
    for key, (name, projects) in sorted(skills.items()):
        intro += f'<p id="{key}"><b>{html.escape(name)}</b> {html.escape(SKILLS.get(name,""))} {" · ".join(projects)}</p>'
    markup = (
        (TOOL / "page.html").read_text().replace("@@GH@@", GH).replace("@@PDF@@", PDF)
    )
    markup = (
        markup.replace("@@PERSONAL@@", make_home())
        .replace("@@NOSCRIPT@@", intro + "</main>")
        .replace(
            "@@CATALOG@@", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
        )
    )
    (DOCS / "index.html").write_text(markup)
    (DOCS / ".nojekyll").touch()
    share_pages()


def share_pages():
    """Static addresses for profiles and crawlers that remove URL fragments."""
    folder = DOCS / "share"
    folder.mkdir(exist_ok=True)
    for key in (
        "soundings-math",
        "qscope",
        "atlasfs",
        "companion",
        "helix",
        "tree",
        "latest",
    ):
        if key == "latest":
            title = "Latest public projects"
            description = "Explore my newest public builds, try the demos and see where the projects connect in my 3D skill tree."
            fragment = key
        elif key == "tree":
            title = "Interactive skill tree"
            description = "Explore my courses, projects and skills in 3D."
            fragment = key
        else:
            title = html.escape(ITEMS[key]["title"])
            description = html.escape(ITEMS[key]["summary"])
            fragment = "project-" + key
        url = f"{WEB}share/{key}.html"
        image = (
            f"share/{key}.png" if (folder / f"{key}.png").exists() else "preview.png"
        )
        (folder / f"{key}.html").write_text(f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {NAME}</title>
<link rel="canonical" href="{url}">
<meta name="description" content="{description}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title} · {NAME}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{WEB}{image}">
<script>location.replace("../#{fragment}")</script>
</head>
<body>
<h1>{title}</h1>
<p>{description}</p>
<a href="../#{fragment}">Open {title} in {NAME}’s portfolio</a>
</body>
</html>
""")


def profile(path=None):
    def li(key, title=None):
        return f'[{title or ITEMS[key]["title"]}]({WEB}#{key})'

    from hashlib import sha256

    version = sha256((DOCS / "index.html").read_bytes()).hexdigest()[:12]
    last_build = ""
    if PUBLIC_WORK:
        repo, item = PUBLIC_WORK[0]
        last_build = f"\nLatest public project · **[{item['title']}]({WEB}#project-{item['id']})** · [Code]({GH}/{repo['name']})\n"
    lead = f"""# {NAME}

I study computer science at Georgia Tech. At the Georgia Tech Research Institute, I simulate molecular spectra and test radar simulations. I’ve also worked on document search at [IBM]({WEB}#project-ibm) and numerical reproducibility at [Sandia]({WEB}#project-sandia).

[**Portfolio**]({WEB}) · [**Résumé (PDF)**]({WEB}{PDF}) · [Experience]({WEB}#experience) · [Latest builds]({WEB}share/latest.html) · [Projects]({WEB}#projects) · [Research]({WEB}#research) · [LinkedIn]({LINKEDIN})
{last_build}
## [Explore the 3D skill tree]({WEB}#tree)

[Take a storage node offline in AtlasFS]({WEB}#cs1332?topic=cs1332-2&project=atlasfs) and watch the read move to another copy. Open another project to see where they share a skill. Drag to rotate the tree and its models together.

[![AtlasFS growing from the keyed lookups branch in my 3D skill tree]({WEB}preview.png?v={version})]({WEB}#cs1332?topic=cs1332-2&project=atlasfs)

## Selected work

"""
    selected = [
        (
            "qscope",
            "My team won the Georgia Tech Quantum Hackathon. Replay the seven experiments that located a change in a four-qubit system.",
            "Replay the run",
        ),
        (
            "zebrafish",
            "We used the timing of zebrafish neural activity to control the motor on a submersible. Change the signal threshold to see which events count.",
            "Try the model",
        ),
        (
            "companion",
            "I built 42 Manim scenes for the first chapter of MATH 1554. Move one equation and see why the solution stays put.",
            "Try row reduction",
        ),
        (
            "helix",
            "I wrote a compiler that simplifies expressions before generating instructions. Step through the syntax tree for 2 + 3 × 4.",
            "Fold the expression",
        ),
    ]
    for key, desc, action in selected:
        i = ITEMS[key]
        refs = [f"[{action}]({WEB}#project-{key})"]
        refs += [f"[{label}]({url})" for label, url in i["links"][:2]]
        lead += f"**{li(key)}** · {desc}\n\n" + " · ".join(refs) + "\n\n"
    other_builds = [p for _, p in PUBLIC_WORK[1:] if p.get("auto")]
    if other_builds:
        lead += "## More public projects\n\n"
        for project in other_builds[:4]:
            lead += f'- {li(project["id"])} · {", ".join(project["skills"][:3])} · [Repository]({project["links"][0][1]})\n'
    lead += f"""
## Publication

A. Goyal, D. Iliev and R. Guardado. [{PAPER_TITLE}]({PAPER}). *IEEE Underwater Technology*, 2025.

<details>
<summary>Browse projects and experience by field</summary>

| Field | Projects and experience |
| --- | --- |
"""
    for b in BRANCHES:
        links = " · ".join(li(i["id"], i["short"]) for i in b["items"])
        lead += f'| [{b["title"]}]({WEB}#{b["id"]}) | {links} |\n'
    lead += """
</details>

<details>
<summary>Explore the Georgia Tech courses behind the tree</summary>

| Path | Courses |
| --- | --- |
"""
    for branch in PATHS:
        nodes = [f"[{c['title']}]({WEB}#{c['id']})" for c in branch["courses"]]
        lead += f"| {branch['title']} | {' · '.join(nodes)} |\n"
    lead += f"""
</details>

[Skills]({WEB}#tags) · [Course notes]({WEB}#notes) · [Writeups]({WEB}#writeups) · [Portfolio source]({GH}/{ACCOUNT}.github.io)
"""
    (DOCS / "github-profile.md").write_text(lead)
    if path is None:
        return
    assert path.is_dir() and path.name in ("profile", ACCOUNT)
    (path / "README.md").write_text(lead)
    d = path / "docs"
    d.mkdir(exist_ok=True)
    (d / ".nojekyll").touch()
    (d / "index.html").write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>{NAME} · Portfolio</title><link rel="canonical" href="{WEB}">
<script>location.replace("{WEB}"+location.search+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url={WEB}"></noscript></head>
<body><a href="{WEB}">{NAME} · Interactive skill tree</a></body></html>
""")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile", type=Path)
    parser.add_argument("--html-only", action="store_true")
    args = parser.parse_args()
    verify()
    page()
    if not args.html_only:
        from resume import build

        build(DOCS)
    profile(args.profile.resolve() if args.profile else None)
